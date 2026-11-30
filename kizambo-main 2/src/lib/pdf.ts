import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import * as XLSX from 'xlsx';
import type { Establishment, Discipline, Student, Attendance } from './db';
import {
  type StudentTrimesterResult,
  type DisciplineStat,
  type AnnualResult,
  formatNote,
  computeTrimesterResults,
  computeAnnualResults,
  round2,
} from './calculations';
import { computeAttendanceTotals, formatTotalsLine } from './attendance';
import { saveFile } from './download';

function formatStudentName(student: { last_name: string; first_name: string; sex: string | null }): string {
  const sexLabel = student.sex === 'M' ? ' (M)' : student.sex === 'F' ? ' (F)' : '';
  return `${student.last_name} ${student.first_name}${sexLabel}`;
}

const COLORS = {
  red: [206, 23, 23] as [number, number, number],
  yellow: [240, 180, 16] as [number, number, number],
  green: [34, 139, 34] as [number, number, number],
  dark: [30, 30, 30] as [number, number, number],
  lightGray: [245, 245, 245] as [number, number, number],
  mediumGray: [128, 128, 128] as [number, number, number],
};

function addHeader(doc: jsPDF, est: Establishment, trimesterLabel: string, studentLabel: string) {
  const pageWidth = doc.internal.pageSize.getWidth();

  doc.setFontSize(10);
  doc.setFont('helvetica', 'bold');
  doc.setTextColor(...COLORS.dark);
  doc.text('BURKINA FASO', pageWidth / 2, 12, { align: 'center' });
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8);

  doc.setFontSize(9);
  doc.setFont('helvetica', 'italic');
  doc.text('La patrie ou la mort, nous vaincrons !', pageWidth / 2, 22, { align: 'center' });

  doc.setDrawColor(...COLORS.red);
  doc.setLineWidth(0.8);
  doc.line(14, 26, pageWidth - 14, 26);

  doc.setFontSize(16);
  doc.setFont('helvetica', 'bold');
  doc.setTextColor(...COLORS.red);
  doc.text(est.name || 'Établissement', pageWidth / 2, 35, { align: 'center' });

  doc.setFontSize(9);
  doc.setFont('helvetica', 'normal');
  doc.setTextColor(...COLORS.dark);
  const infoLines: string[] = [];
  if (est.address) infoLines.push(est.address);
  if (est.phone) infoLines.push(`Tél: ${est.phone}`);
  infoLines.push(`Année scolaire: ${est.school_year}`);
  if (infoLines.length > 0) {
    doc.text(infoLines.join('  -  '), pageWidth / 2, 41, { align: 'center' });
  }

  doc.setDrawColor(...COLORS.green);
  doc.setLineWidth(0.5);
  doc.line(14, 45, pageWidth - 14, 45);

  doc.setFontSize(12);
  doc.setFont('helvetica', 'bold');
  doc.setTextColor(...COLORS.green);
  doc.text('BULLETIN DE NOTES', pageWidth / 2, 53, { align: 'center' });

  doc.setFontSize(9);
  doc.setFont('helvetica', 'normal');
  doc.setTextColor(...COLORS.dark);
  let y = 60;
  if (est.class_name) {
    doc.text(`Classe: ${est.class_name}`, 14, y);
  }
  doc.text(trimesterLabel, pageWidth / 2, y, { align: 'center' });
  doc.text(studentLabel, pageWidth - 14, y, { align: 'right' });
  y += 6;

  return y;
}

function addFooter(doc: jsPDF, est: Establishment, y: number) {
  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();

  doc.setDrawColor(...COLORS.mediumGray);
  doc.setLineWidth(0.3);
  doc.line(14, y, pageWidth - 14, y);

  doc.setFontSize(8);
  doc.setFont('helvetica', 'normal');
  doc.setTextColor(...COLORS.mediumGray);
  doc.text(
    `${est.name || 'SOLLE'} - ${est.school_year}`,
    pageWidth / 2,
    pageHeight - 10,
    { align: 'center' },
  );
}

async function savePdf(doc: jsPDF, fileName: string) {
  const blob = doc.output('blob');
  await saveFile({ blob, fileName });
}

export async function generateBulletinPDF(
  est: Establishment,
  result: StudentTrimesterResult,
  trimester: number,
  attendances: Attendance[] = [],
) {
  const doc = new jsPDF('p', 'mm', 'a4');
  const pageWidth = doc.internal.pageSize.getWidth();

  const studentName = formatStudentName(result.student);
  const matricule = result.student.matricule ? `Matr: ${result.student.matricule}` : '';
  let y = addHeader(doc, est, `Trimestre ${trimester}`, `${studentName}${matricule ? '  ' + matricule : ''}`);

  y += 2;

  autoTable(doc, {
    startY: y,
    head: [['Discipline', 'Coef.', 'Note', 'Points']],
    body: result.grades.map((g) => [
      g.discipline.name,
      g.discipline.coefficient.toString(),
      g.note !== null ? formatNote(g.note) : '-',
      g.points !== null ? formatNote(g.points) : '-',
    ]),
    foot: [
      [
        'TOTAL',
        result.totalCoefficients.toString(),
        '',
        formatNote(result.totalPoints),
      ],
    ],
    theme: 'grid',
    headStyles: {
      fillColor: COLORS.red,
      textColor: [255, 255, 255],
      fontStyle: 'bold',
      fontSize: 9,
    },
    footStyles: {
      fillColor: COLORS.lightGray,
      textColor: COLORS.dark,
      fontStyle: 'bold',
      fontSize: 9,
    },
    bodyStyles: { fontSize: 9, textColor: COLORS.dark },
    alternateRowStyles: { fillColor: [252, 252, 252] },
    columnStyles: {
      0: { cellWidth: 80 },
      1: { cellWidth: 25, halign: 'center' },
      2: { cellWidth: 30, halign: 'center' },
      3: { cellWidth: 30, halign: 'center' },
    },
    margin: { left: 14, right: 14 },
  });

  // @ts-expect-error - autoTable adds lastAutoTable to doc
  y = doc.lastAutoTable.finalY + 8;

  // Summary box
  const boxWidth = pageWidth - 28;
  const boxHeight = 28;
  doc.setFillColor(...COLORS.lightGray);
  doc.setDrawColor(...COLORS.green);
  doc.setLineWidth(0.5);
  doc.roundedRect(14, y, boxWidth, boxHeight, 2, 2, 'FD');

  doc.setFontSize(9);
  doc.setFont('helvetica', 'bold');
  doc.setTextColor(...COLORS.dark);
  doc.text(`Moyenne: ${formatNote(result.average)}`, 20, y + 8);
  doc.text(`Rang: ${result.rank ? result.rank + (result.rank === 1 ? 'er' : 'e') : '-'}`, 20, y + 16);
  doc.text(`Total Coef: ${result.totalCoefficients}`, 20, y + 24);

  doc.text(`Total Points: ${formatNote(result.totalPoints)}`, pageWidth / 2, y + 8);
  const observation =
    result.average === null
      ? 'Non évalué'
      : result.average >= 5
        ? 'Admis'
        : 'Insuffisant';
  doc.text(`Observation: ${observation}`, pageWidth / 2, y + 16);
  const attTotals = computeAttendanceTotals(attendances, result.student.id, trimester);
  doc.text(`Absences: ${attTotals.totalAbsences} (J: ${attTotals.justifiedAbsences}, NJ: ${attTotals.unjustifiedAbsences}) - Retards: ${attTotals.late}`, pageWidth / 2, y + 24);
  if (est.motto) {
    doc.setFont('helvetica', 'italic');
    doc.setFontSize(7);
    const mottoLines = doc.splitTextToSize(est.motto, boxWidth / 2 - 10);
    doc.text(mottoLines, pageWidth / 2, y + 24);
  }

  y += boxHeight + 10;

  // Signatures
  doc.setFontSize(9);
  doc.setFont('helvetica', 'bold');
  doc.setTextColor(...COLORS.dark);
  doc.text('L\'enseignant', 30, y);
  doc.text('Le responsable / Directeur', pageWidth - 60, y, { align: 'center' });
  if (est.teacher_name) {
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8);
    doc.text(est.teacher_name, 30, y + 5);
  }
  if (est.director_name) {
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8);
    doc.text(est.director_name, pageWidth - 60, y + 5, { align: 'center' });
  }

  doc.setDrawColor(...COLORS.mediumGray);
  doc.line(20, y + 14, 70, y + 14);
  doc.line(pageWidth - 90, y + 14, pageWidth - 30, y + 14);

  addFooter(doc, est, y + 20);

  const fileName = `Bulletin_${result.student.last_name}_${result.student.first_name}_T${trimester}.pdf`;
  await savePdf(doc, fileName);
}

export async function generateAllBulletinsPDF(
  est: Establishment,
  students: Student[],
  disciplines: Discipline[],
  grades: { student_id: string; discipline_id: string; trimester: number; note: number }[],
  trimester: number,
) {
  const results = computeTrimesterResults(
    students,
    disciplines,
    grades as never,
    trimester,
  );

  const doc = new jsPDF('p', 'mm', 'a4');

  results.forEach((result, idx) => {
    if (idx > 0) doc.addPage();
    const studentName = formatStudentName(result.student);
    const matricule = result.student.matricule ? `Matr: ${result.student.matricule}` : '';
    let y = addHeader(doc, est, `Trimestre ${trimester}`, `${studentName}${matricule ? '  ' + matricule : ''}`);
    y += 2;

    autoTable(doc, {
      startY: y,
      head: [['Discipline', 'Coef.', 'Note', 'Points']],
      body: result.grades.map((g) => [
        g.discipline.name,
        g.discipline.coefficient.toString(),
        g.note !== null ? formatNote(g.note) : '-',
        g.points !== null ? formatNote(g.points) : '-',
      ]),
      foot: [['TOTAL', result.totalCoefficients.toString(), '', formatNote(result.totalPoints)]],
      theme: 'grid',
      headStyles: { fillColor: COLORS.red, textColor: [255, 255, 255], fontStyle: 'bold', fontSize: 9 },
      footStyles: { fillColor: COLORS.lightGray, textColor: COLORS.dark, fontStyle: 'bold', fontSize: 9 },
      bodyStyles: { fontSize: 9, textColor: COLORS.dark },
      alternateRowStyles: { fillColor: [252, 252, 252] },
      columnStyles: {
        0: { cellWidth: 80 },
        1: { cellWidth: 25, halign: 'center' },
        2: { cellWidth: 30, halign: 'center' },
        3: { cellWidth: 30, halign: 'center' },
      },
      margin: { left: 14, right: 14 },
    });

    // @ts-expect-error
    y = doc.lastAutoTable.finalY + 8;

    const pageWidth = doc.internal.pageSize.getWidth();
    const boxWidth = pageWidth - 28;
    const boxHeight = 28;
    doc.setFillColor(...COLORS.lightGray);
    doc.setDrawColor(...COLORS.green);
    doc.setLineWidth(0.5);
    doc.roundedRect(14, y, boxWidth, boxHeight, 2, 2, 'FD');

    doc.setFontSize(9);
    doc.setFont('helvetica', 'bold');
    doc.setTextColor(...COLORS.dark);
    doc.text(`Moyenne: ${formatNote(result.average)}`, 20, y + 8);
    doc.text(`Rang: ${result.rank ? result.rank + (result.rank === 1 ? 'er' : 'e') : '-'}`, 20, y + 16);
    doc.text(`Total Coef: ${result.totalCoefficients}`, 20, y + 24);
    doc.text(`Total Points: ${formatNote(result.totalPoints)}`, pageWidth / 2, y + 8);
    const observation = result.average === null ? 'Non évalué' : result.average >= 5 ? 'Admis' : 'Insuffisant';
    doc.text(`Observation: ${observation}`, pageWidth / 2, y + 16);

    y += boxHeight + 10;
    doc.setFontSize(9);
    doc.setFont('helvetica', 'bold');
    doc.text("L'enseignant", 30, y);
    doc.text('Le responsable', pageWidth - 60, y, { align: 'center' });
    doc.setDrawColor(...COLORS.mediumGray);
    doc.line(20, y + 14, 70, y + 14);
    doc.line(pageWidth - 90, y + 14, pageWidth - 30, y + 14);
    addFooter(doc, est, y + 20);
  });

  await savePdf(doc, `Bulletins_Tous_T${trimester}.pdf`);
}

export async function generateDisciplineReportPDF(
  est: Establishment,
  stat: DisciplineStat,
  trimester: number,
) {
  const doc = new jsPDF('p', 'mm', 'a4');
  const pageWidth = doc.internal.pageSize.getWidth();

  doc.setFontSize(14);
  doc.setFont('helvetica', 'bold');
  doc.setTextColor(...COLORS.red);
  doc.text(est.name || 'Établissement', pageWidth / 2, 18, { align: 'center' });

  doc.setFontSize(10);
  doc.setFont('helvetica', 'normal');
  doc.setTextColor(...COLORS.dark);
  doc.text(`Année: ${est.school_year}  -  Classe: ${est.class_name || ''}  -  Trimestre ${trimester}`, pageWidth / 2, 24, { align: 'center' });

  doc.setFontSize(12);
  doc.setFont('helvetica', 'bold');
  doc.setTextColor(...COLORS.green);
  doc.text(`Rapport par discipline: ${stat.discipline.name}`, pageWidth / 2, 32, { align: 'center' });

  doc.setDrawColor(...COLORS.red);
  doc.setLineWidth(0.5);
  doc.line(14, 36, pageWidth - 14, 36);

  let y = 42;

  autoTable(doc, {
    startY: y,
    head: [['Élève', 'Note', 'Coef.', 'Points', 'Rang']],
    body: stat.students.map((s) => [
      formatStudentName(s.student),
      formatNote(s.note),
      stat.discipline.coefficient.toString(),
      formatNote(s.points),
      s.rank === 1 ? '1er' : `${s.rank}e`,
    ]),
    theme: 'striped',
    headStyles: { fillColor: COLORS.green, textColor: [255, 255, 255], fontStyle: 'bold', fontSize: 9 },
    bodyStyles: { fontSize: 9, textColor: COLORS.dark },
    columnStyles: {
      1: { halign: 'center' },
      2: { halign: 'center' },
      3: { halign: 'center' },
      4: { halign: 'center' },
    },
    margin: { left: 14, right: 14 },
  });

  // @ts-expect-error
  y = doc.lastAutoTable.finalY + 8;

  const girlsPassing = stat.students.filter((s) => s.student.sex === 'F' && s.note >= 5).length;
  const boysPassing = stat.students.filter((s) => s.student.sex === 'M' && s.note >= 5).length;
  const girlsFailing = stat.students.filter((s) => s.student.sex === 'F' && s.note < 5).length;
  const boysFailing = stat.students.filter((s) => s.student.sex === 'M' && s.note < 5).length;

  const stats = [
    ['Filles ayant la moyenne', girlsPassing.toString()],
    ['Garçons ayant la moyenne', boysPassing.toString()],
    ['Filles n\'ont pas la moyenne', girlsFailing.toString()],
    ['Garçons n\'ont pas la moyenne', boysFailing.toString()],
    ['Moyenne de la classe', formatNote(stat.classAverage)],
    ['Meilleure note', formatNote(stat.bestNote)],
    ['Plus faible note', formatNote(stat.worstNote)],
    ['Élèves évalués', stat.evaluatedCount.toString()],
    ['Ont la moyenne', stat.passingCount.toString()],
    ['N\'ont pas la moyenne', stat.failingCount.toString()],
    ['Taux de réussite', stat.passRate !== null ? `${formatNote(stat.passRate)}%` : '-'],
  ];

  autoTable(doc, {
    startY: y,
    head: [['Statistique', 'Valeur']],
    body: stats,
    theme: 'grid',
    headStyles: { fillColor: COLORS.yellow, textColor: COLORS.dark, fontStyle: 'bold', fontSize: 9 },
    bodyStyles: { fontSize: 9, textColor: COLORS.dark },
    didParseCell: (data) => {
      if (data.section === 'body' && data.row.index >= 2 && data.row.index <= 3 && data.column.index === 1) {
        data.cell.styles.textColor = COLORS.red;
      }
    },
    columnStyles: { 1: { halign: 'center' } },
    margin: { left: 14, right: 14 },
  });

  addFooter(doc, est, doc.internal.pageSize.getHeight() - 15);

  await savePdf(doc, `Rapport_${stat.discipline.name}_T${trimester}.pdf`);
}

export async function generateAllDisciplineReportsPDF(
  est: Establishment,
  stats: DisciplineStat[],
  trimester: number,
) {
  const doc = new jsPDF('p', 'mm', 'a4');
  const pageWidth = doc.internal.pageSize.getWidth();

  stats.forEach((stat, idx) => {
    if (idx > 0) doc.addPage();

    doc.setFontSize(14);
    doc.setFont('helvetica', 'bold');
    doc.setTextColor(...COLORS.red);
    doc.text(est.name || 'Établissement', pageWidth / 2, 18, { align: 'center' });

    doc.setFontSize(10);
    doc.setFont('helvetica', 'normal');
    doc.setTextColor(...COLORS.dark);
    doc.text(`Année: ${est.school_year}  -  Classe: ${est.class_name || ''}  -  Trimestre ${trimester}`, pageWidth / 2, 24, { align: 'center' });

    doc.setFontSize(12);
    doc.setFont('helvetica', 'bold');
    doc.setTextColor(...COLORS.green);
    doc.text(`Rapport par discipline: ${stat.discipline.name}`, pageWidth / 2, 32, { align: 'center' });

    doc.setDrawColor(...COLORS.red);
    doc.setLineWidth(0.5);
    doc.line(14, 36, pageWidth - 14, 36);

    let y = 42;

    autoTable(doc, {
      startY: y,
      head: [['Élève', 'Note', 'Coef.', 'Points', 'Rang']],
      body: stat.students.map((s) => [
        formatStudentName(s.student),
        formatNote(s.note),
        stat.discipline.coefficient.toString(),
        formatNote(s.points),
        s.rank === 1 ? '1er' : `${s.rank}e`,
      ]),
      theme: 'striped',
      headStyles: { fillColor: COLORS.green, textColor: [255, 255, 255], fontStyle: 'bold', fontSize: 9 },
      bodyStyles: { fontSize: 9, textColor: COLORS.dark },
      columnStyles: { 1: { halign: 'center' }, 2: { halign: 'center' }, 3: { halign: 'center' }, 4: { halign: 'center' } },
      margin: { left: 14, right: 14 },
    });

    // @ts-expect-error
    y = doc.lastAutoTable.finalY + 8;

    const girlsPassing = stat.students.filter((s) => s.student.sex === 'F' && s.note >= 5).length;
    const boysPassing = stat.students.filter((s) => s.student.sex === 'M' && s.note >= 5).length;
    const girlsFailing = stat.students.filter((s) => s.student.sex === 'F' && s.note < 5).length;
    const boysFailing = stat.students.filter((s) => s.student.sex === 'M' && s.note < 5).length;

    const statsData = [
      ['Filles ayant la moyenne', girlsPassing.toString()],
      ['Garçons ayant la moyenne', boysPassing.toString()],
      ['Filles n\'ont pas la moyenne', girlsFailing.toString()],
      ['Garçons n\'ont pas la moyenne', boysFailing.toString()],
      ['Moyenne de la classe', formatNote(stat.classAverage)],
      ['Meilleure note', formatNote(stat.bestNote)],
      ['Plus faible note', formatNote(stat.worstNote)],
      ['Élèves évalués', stat.evaluatedCount.toString()],
      ['Ont la moyenne', stat.passingCount.toString()],
      ['N\'ont pas la moyenne', stat.failingCount.toString()],
      ['Taux de réussite', stat.passRate !== null ? `${formatNote(stat.passRate)}%` : '-'],
    ];

    autoTable(doc, {
      startY: y,
      head: [['Statistique', 'Valeur']],
      body: statsData,
      theme: 'grid',
      headStyles: { fillColor: COLORS.yellow, textColor: COLORS.dark, fontStyle: 'bold', fontSize: 9 },
      bodyStyles: { fontSize: 9, textColor: COLORS.dark },
      didParseCell: (data) => {
        if (data.section === 'body' && data.row.index >= 2 && data.row.index <= 3 && data.column.index === 1) {
          data.cell.styles.textColor = COLORS.red;
        }
      },
      columnStyles: { 1: { halign: 'center' } },
      margin: { left: 14, right: 14 },
    });

    addFooter(doc, est, doc.internal.pageSize.getHeight() - 15);
  });

  await savePdf(doc, `Rapport_Toutes_Disciplines_T${trimester}.pdf`);
}

export async function generateRankingPDF(
  est: Establishment,
  results: StudentTrimesterResult[],
  trimester: number,
) {
  const doc = new jsPDF('p', 'mm', 'a4');
  const pageWidth = doc.internal.pageSize.getWidth();

  doc.setFontSize(14);
  doc.setFont('helvetica', 'bold');
  doc.setTextColor(...COLORS.red);
  doc.text(est.name || 'Établissement', pageWidth / 2, 18, { align: 'center' });

  doc.setFontSize(10);
  doc.setFont('helvetica', 'normal');
  doc.setTextColor(...COLORS.dark);
  doc.text(`Année: ${est.school_year}  -  Classe: ${est.class_name || ''}  -  Trimestre ${trimester}`, pageWidth / 2, 24, { align: 'center' });

  doc.setFontSize(12);
  doc.setFont('helvetica', 'bold');
  doc.setTextColor(...COLORS.green);
  doc.text('Classement général', pageWidth / 2, 32, { align: 'center' });

  doc.setDrawColor(...COLORS.red);
  doc.setLineWidth(0.5);
  doc.line(14, 36, pageWidth - 14, 36);

  const ranked = results
    .filter((r) => r.average !== null)
    .sort((a, b) => (b.average ?? 0) - (a.average ?? 0));

  autoTable(doc, {
    startY: 42,
    head: [['Rang', 'Élève', 'Total Coef.', 'Total Points', 'Moyenne', 'Observation']],
    body: ranked.map((r) => [
      r.rank === 1 ? '1er' : `${r.rank}e`,
      formatStudentName(r.student),
      r.totalCoefficients.toString(),
      formatNote(r.totalPoints),
      formatNote(r.average),
      r.average !== null && r.average >= 5 ? 'Admis' : 'Insuffisant',
    ]),
    theme: 'striped',
    headStyles: { fillColor: COLORS.red, textColor: [255, 255, 255], fontStyle: 'bold', fontSize: 9 },
    bodyStyles: { fontSize: 9, textColor: COLORS.dark },
    columnStyles: { 0: { halign: 'center' }, 2: { halign: 'center' }, 3: { halign: 'center' }, 4: { halign: 'center' }, 5: { halign: 'center' } },
    margin: { left: 14, right: 14 },
  });

  addFooter(doc, est, doc.internal.pageSize.getHeight() - 15);

  await savePdf(doc, `Classement_T${trimester}.pdf`);
}

export async function generateAnnualRankingPDF(
  est: Establishment,
  results: AnnualResult[],
) {
  const doc = new jsPDF('p', 'mm', 'a4');
  const pageWidth = doc.internal.pageSize.getWidth();

  doc.setFontSize(14);
  doc.setFont('helvetica', 'bold');
  doc.setTextColor(...COLORS.red);
  doc.text(est.name || 'Établissement', pageWidth / 2, 18, { align: 'center' });

  doc.setFontSize(10);
  doc.setFont('helvetica', 'normal');
  doc.setTextColor(...COLORS.dark);
  doc.text(`Année: ${est.school_year}  -  Classe: ${est.class_name || ''}`, pageWidth / 2, 24, { align: 'center' });

  doc.setFontSize(12);
  doc.setFont('helvetica', 'bold');
  doc.setTextColor(...COLORS.green);
  doc.text('Classement annuel', pageWidth / 2, 32, { align: 'center' });

  doc.setDrawColor(...COLORS.red);
  doc.setLineWidth(0.5);
  doc.line(14, 36, pageWidth - 14, 36);

  const ranked = results
    .filter((r) => r.annualAverage !== null)
    .sort((a, b) => (b.annualAverage ?? 0) - (a.annualAverage ?? 0));

  autoTable(doc, {
    startY: 42,
    head: [['Rang', 'Élève', 'Trim. 1', 'Trim. 2', 'Trim. 3', 'Moy. Ann.', 'Observations']],
    body: ranked.map((r) => [
      r.rank === 1 ? '1er' : `${r.rank}e`,
      formatStudentName(r.student),
      formatNote(r.trimesterAverages[0]),
      formatNote(r.trimesterAverages[1]),
      formatNote(r.trimesterAverages[2]),
      formatNote(r.annualAverage),
      r.student.observation || '',
    ]),
    theme: 'striped',
    headStyles: { fillColor: COLORS.green, textColor: [255, 255, 255], fontStyle: 'bold', fontSize: 8 },
    bodyStyles: { fontSize: 8, textColor: COLORS.dark },
    columnStyles: { 0: { halign: 'center' }, 2: { halign: 'center' }, 3: { halign: 'center' }, 4: { halign: 'center' }, 5: { halign: 'center' } },
    margin: { left: 14, right: 14 },
  });

  addFooter(doc, est, doc.internal.pageSize.getHeight() - 15);

  await savePdf(doc, 'Classement_Annuel.pdf');
}

export async function generateClassStatsPDF(
  est: Establishment,
  allStats: DisciplineStat[][],
  trimester: number,
) {
  const doc = new jsPDF('p', 'mm', 'a4');
  const pageWidth = doc.internal.pageSize.getWidth();

  doc.setFontSize(14);
  doc.setFont('helvetica', 'bold');
  doc.setTextColor(...COLORS.red);
  doc.text(est.name || 'Établissement', pageWidth / 2, 18, { align: 'center' });

  doc.setFontSize(10);
  doc.setFont('helvetica', 'normal');
  doc.setTextColor(...COLORS.dark);
  doc.text(`Année: ${est.school_year}  -  Classe: ${est.class_name || ''}`, pageWidth / 2, 24, { align: 'center' });

  doc.setFontSize(12);
  doc.setFont('helvetica', 'bold');
  doc.setTextColor(...COLORS.green);
  doc.text('Statistiques de la classe', pageWidth / 2, 32, { align: 'center' });

  doc.setDrawColor(...COLORS.red);
  doc.setLineWidth(0.5);
  doc.line(14, 36, pageWidth - 14, 36);

  const trimesterStats = allStats[trimester - 1] || [];

  autoTable(doc, {
    startY: 42,
    head: [['Discipline', 'Moy. Classe', 'Meilleure', 'Plus Faible', 'Évalués', 'Ont la moy.', 'N\'ont pas', '% Réussite']],
    body: trimesterStats.map((s) => [
      s.discipline.name,
      formatNote(s.classAverage),
      formatNote(s.bestNote),
      formatNote(s.worstNote),
      s.evaluatedCount.toString(),
      s.passingCount.toString(),
      s.failingCount.toString(),
      s.passRate !== null ? `${formatNote(s.passRate)}%` : '-',
    ]),
    theme: 'grid',
    headStyles: { fillColor: COLORS.yellow, textColor: COLORS.dark, fontStyle: 'bold', fontSize: 8 },
    bodyStyles: { fontSize: 8, textColor: COLORS.dark },
    columnStyles: { 1: { halign: 'center' }, 2: { halign: 'center' }, 3: { halign: 'center' }, 4: { halign: 'center' }, 5: { halign: 'center' }, 6: { halign: 'center' }, 7: { halign: 'center' } },
    margin: { left: 14, right: 14 },
  });

  addFooter(doc, est, doc.internal.pageSize.getHeight() - 15);

  await savePdf(doc, `Statistiques_Classe_T${trimester}.pdf`);
}

export async function exportRankingExcel(
  _est: Establishment,
  results: StudentTrimesterResult[],
  trimester: number,
) {
  const data = results
    .filter((r) => r.average !== null)
    .sort((a, b) => (b.average ?? 0) - (a.average ?? 0))
    .map((r) => ({
      Rang: r.rank === 1 ? '1er' : `${r.rank}e`,
      Élève: formatStudentName(r.student),
      'Total Coef': r.totalCoefficients,
      'Total Points': r.totalPoints,
      Moyenne: r.average,
      Observation: r.average !== null && r.average >= 5 ? 'Admis' : 'Insuffisant',
    }));

  const ws = XLSX.utils.json_to_sheet(data);
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, `Trimestre ${trimester}`);
  const blob = new Blob(
    [XLSX.write(wb, { bookType: 'xlsx', type: 'array' })],
    { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' },
  );
  await saveFile({ blob, fileName: `Classement_T${trimester}.xlsx` });
}

export async function exportAnnualRankingExcel(
  _est: Establishment,
  students: Student[],
  disciplines: Discipline[],
  grades: { student_id: string; discipline_id: string; trimester: number; note: number }[],
) {
  const results = computeAnnualResults(students, disciplines, grades as never);
  const data = results
    .filter((r) => r.annualAverage !== null)
    .sort((a, b) => (b.annualAverage ?? 0) - (a.annualAverage ?? 0))
    .map((r) => ({
      Rang: r.rank === 1 ? '1er' : `${r.rank}e`,
      Élève: formatStudentName(r.student),
      'Trimestre 1': r.trimesterAverages[0],
      'Trimestre 2': r.trimesterAverages[1],
      'Trimestre 3': r.trimesterAverages[2],
      'Moyenne Annuelle': r.annualAverage,
    }));

  const ws = XLSX.utils.json_to_sheet(data);
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, 'Classement Annuel');
  const blob = new Blob(
    [XLSX.write(wb, { bookType: 'xlsx', type: 'array' })],
    { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' },
  );
  await saveFile({ blob, fileName: 'Classement_Annuel.xlsx' });
}

export async function generateGradeEntryPDF(
  est: Establishment,
  disciplines: Discipline[],
  students: Student[],
  grades: { student_id: string; discipline_id: string; trimester: number; note: number }[],
  trimester: number,
) {
  const doc = new jsPDF('l', 'mm', 'a4');
  const pageWidth = doc.internal.pageSize.getWidth();

  doc.setFontSize(14);
  doc.setFont('helvetica', 'bold');
  doc.setTextColor(...COLORS.red);
  doc.text(est.name || 'Établissement', pageWidth / 2, 18, { align: 'center' });

  doc.setFontSize(10);
  doc.setFont('helvetica', 'normal');
  doc.setTextColor(...COLORS.dark);
  doc.text(`Année: ${est.school_year}  -  Classe: ${est.class_name || ''}  -  Trimestre ${trimester}`, pageWidth / 2, 24, { align: 'center' });

  doc.setFontSize(12);
  doc.setFont('helvetica', 'bold');
  doc.setTextColor(...COLORS.green);
  doc.text('Saisie des notes', pageWidth / 2, 32, { align: 'center' });

  doc.setDrawColor(...COLORS.red);
  doc.setLineWidth(0.5);
  doc.line(14, 36, pageWidth - 14, 36);

  const sortedDisciplines = [...disciplines].sort((a, b) => a.display_order - b.display_order);
  const sortedStudents = [...students].sort((a, b) =>
    a.last_name.localeCompare(b.last_name, 'fr') || a.first_name.localeCompare(b.first_name, 'fr'),
  );

  const head = [['Élève', ...sortedDisciplines.map((d) => `${d.name}\n(Coef. ${d.coefficient})`), 'Moyenne', 'Rang']];

  const trimesterGrades = grades.filter((g) => g.trimester === trimester);
  const results = computeTrimesterResults(students, sortedDisciplines, grades as never, trimester);

  const body = sortedStudents.map((student) => {
    const result = results.find((r) => r.student.id === student.id);
    const row: string[] = [formatStudentName(student)];
    sortedDisciplines.forEach((disc) => {
      const grade = trimesterGrades.find(
        (g) => g.student_id === student.id && g.discipline_id === disc.id,
      );
      row.push(grade ? formatNote(Number(grade.note)) : '-');
    });
    row.push(result?.average !== null ? formatNote(result?.average ?? null) : '-');
    row.push(result?.rank ? (result.rank === 1 ? '1er' : `${result.rank}e`) : '-');
    return row;
  });

  autoTable(doc, {
    startY: 42,
    head,
    body,
    theme: 'grid',
    headStyles: { fillColor: COLORS.green, textColor: [255, 255, 255], fontStyle: 'bold', fontSize: 7 },
    bodyStyles: { fontSize: 7, textColor: COLORS.dark },
    columnStyles: Object.fromEntries(
      sortedDisciplines.map((_, i) => [i + 1, { halign: 'center', cellWidth: 'auto' }]),
    ),
    margin: { left: 14, right: 14 },
    didParseCell: (data) => {
      if (data.section === 'body' && data.column.index > 0 && data.column.index <= sortedDisciplines.length) {
        const val = data.cell.text[0];
        const num = parseFloat(val.replace(',', '.'));
        if (!isNaN(num)) {
          data.cell.styles.textColor = num >= 5 ? COLORS.green : COLORS.red;
        }
      }
    },
  });

  addFooter(doc, est, doc.internal.pageSize.getHeight() - 15);

  await savePdf(doc, `Saisie_Notes_T${trimester}.pdf`);
}

export async function generateAnnualBulletinPDF(
  est: Establishment,
  student: Student,
  disciplines: Discipline[],
  grades: { student_id: string; discipline_id: string; trimester: number; note: number }[],
) {
  const doc = new jsPDF('p', 'mm', 'a4');
  const pageWidth = doc.internal.pageSize.getWidth();

  const studentName = formatStudentName(student);
  const matricule = student.matricule ? `Matr: ${student.matricule}` : '';
  let y = addHeader(doc, est, 'Bilan annuel', `${studentName}${matricule ? '  ' + matricule : ''}`);
  y += 2;

  const sortedDisciplines = [...disciplines].sort((a, b) => a.display_order - b.display_order);

  // Per-discipline, per-trimester notes + annual average
  const disciplineRows = sortedDisciplines.map((disc) => {
    const t1Grade = grades.find((g) => g.student_id === student.id && g.discipline_id === disc.id && g.trimester === 1);
    const t2Grade = grades.find((g) => g.student_id === student.id && g.discipline_id === disc.id && g.trimester === 2);
    const t3Grade = grades.find((g) => g.student_id === student.id && g.discipline_id === disc.id && g.trimester === 3);

    const t1 = t1Grade ? Number(t1Grade.note) : null;
    const t2 = t2Grade ? Number(t2Grade.note) : null;
    const t3 = t3Grade ? Number(t3Grade.note) : null;

    const notes = [t1, t2, t3].filter((n): n is number => n !== null);
    const avg = notes.length > 0 ? round2(notes.reduce((a, b) => a + b, 0) / notes.length) : null;

    return {
      name: disc.name,
      coef: disc.coefficient,
      t1: t1 !== null ? formatNote(t1) : '-',
      t2: t2 !== null ? formatNote(t2) : '-',
      t3: t3 !== null ? formatNote(t3) : '-',
      avg: avg !== null ? formatNote(round2(avg * disc.coefficient)) : '-',
      avgRaw: avg,
    };
  });

  const trimesterAverages = [1, 2, 3].map((t) => {
    const tGrades = grades.filter((g) => g.student_id === student.id && g.trimester === t);
    if (tGrades.length === 0) return null;
    let totalPoints = 0;
    let totalCoeff = 0;
    tGrades.forEach((g) => {
      const disc = disciplines.find((d) => d.id === g.discipline_id);
      if (disc) {
        totalPoints += Number(g.note) * disc.coefficient;
        totalCoeff += disc.coefficient;
      }
    });
    return totalCoeff > 0 ? round2(totalPoints / totalCoeff) : null;
  });

  const completedTrimesters = trimesterAverages.filter((a): a is number => a !== null);
  const annualAverage = completedTrimesters.length > 0
    ? round2(completedTrimesters.reduce((a, b) => a + b, 0) / completedTrimesters.length)
    : null;

  // Compute annual rank
  const allResults = computeAnnualResults(
    [student, ...[] as Student[]],
    disciplines,
    grades as never,
  );

  autoTable(doc, {
    startY: y,
    head: [['Discipline', 'Coef.', 'Trim. 1', 'Trim. 2', 'Trim. 3', 'Moy. Ann.', 'Points']],
    body: disciplineRows.map((r) => [
      r.name,
      r.coef.toString(),
      r.t1,
      r.t2,
      r.t3,
      r.avgRaw !== null ? formatNote(r.avgRaw) : '-',
      r.avgRaw !== null ? formatNote(round2(r.avgRaw * r.coef)) : '-',
    ]),
    theme: 'grid',
    headStyles: { fillColor: COLORS.red, textColor: [255, 255, 255], fontStyle: 'bold', fontSize: 8 },
    bodyStyles: { fontSize: 8, textColor: COLORS.dark },
    columnStyles: {
      1: { halign: 'center' },
      2: { halign: 'center' },
      3: { halign: 'center' },
      4: { halign: 'center' },
      5: { halign: 'center' },
      6: { halign: 'center' },
    },
    margin: { left: 14, right: 14 },
    didParseCell: (data) => {
      if (data.section === 'body') {
        const colIdx = data.column.index;
        if (colIdx >= 2 && colIdx <= 5) {
          const val = data.cell.text[0];
          const num = parseFloat(val.replace(',', '.'));
          if (!isNaN(num)) {
            data.cell.styles.textColor = num >= 5 ? COLORS.green : COLORS.red;
          }
        }
      }
    },
  });

  // @ts-expect-error
  y = doc.lastAutoTable.finalY + 8;

  // Summary box
  const boxWidth = pageWidth - 28;
  const boxHeight = 36;
  doc.setFillColor(...COLORS.lightGray);
  doc.setDrawColor(...COLORS.green);
  doc.setLineWidth(0.5);
  doc.roundedRect(14, y, boxWidth, boxHeight, 2, 2, 'FD');

  doc.setFontSize(9);
  doc.setFont('helvetica', 'bold');
  doc.setTextColor(...COLORS.dark);
  doc.text(`Moyenne Trim. 1: ${formatNote(trimesterAverages[0])}`, 20, y + 8);
  doc.text(`Moyenne Trim. 2: ${formatNote(trimesterAverages[1])}`, 20, y + 16);
  doc.text(`Moyenne Trim. 3: ${formatNote(trimesterAverages[2])}`, 20, y + 24);

  doc.text(`Moyenne Annuelle: ${formatNote(annualAverage)}`, pageWidth / 2, y + 8);
  const observation =
    annualAverage === null ? 'Non évalué' : annualAverage >= 5 ? 'Admis' : 'Insuffisant';
  doc.text(`Observation: ${observation}`, pageWidth / 2, y + 16);
  doc.text(`Rang: ${allResults[0]?.rank ? (allResults[0].rank === 1 ? '1er' : `${allResults[0].rank}e`) : '-'}`, pageWidth / 2, y + 24);

  if (est.motto) {
    doc.setFont('helvetica', 'italic');
    doc.setFontSize(7);
    const mottoLines = doc.splitTextToSize(est.motto, boxWidth / 2 - 10);
    doc.text(mottoLines, pageWidth / 2, y + 32);
  }

  y += boxHeight + 10;

  // Signatures
  doc.setFontSize(9);
  doc.setFont('helvetica', 'bold');
  doc.setTextColor(...COLORS.dark);
  doc.text("L'enseignant", 30, y);
  doc.text('Le responsable / Directeur', pageWidth - 60, y, { align: 'center' });
  if (est.teacher_name) {
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8);
    doc.text(est.teacher_name, 30, y + 5);
  }
  if (est.director_name) {
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8);
    doc.text(est.director_name, pageWidth - 60, y + 5, { align: 'center' });
  }

  doc.setDrawColor(...COLORS.mediumGray);
  doc.line(20, y + 14, 70, y + 14);
  doc.line(pageWidth - 90, y + 14, pageWidth - 30, y + 14);

  addFooter(doc, est, y + 20);

  const fileName = `Bulletin_Annuel_${student.last_name}_${student.first_name}.pdf`;
  await savePdf(doc, fileName);
}

export async function generateAllAnnualBulletinsPDF(
  est: Establishment,
  students: Student[],
  disciplines: Discipline[],
  grades: { student_id: string; discipline_id: string; trimester: number; note: number }[],
) {
  const doc = new jsPDF('p', 'mm', 'a4');
  const pageWidth = doc.internal.pageSize.getWidth();
  const sortedDisciplines = [...disciplines].sort((a, b) => a.display_order - b.display_order);
  const sortedStudents = [...students].sort((a, b) =>
    a.last_name.localeCompare(b.last_name, 'fr') || a.first_name.localeCompare(b.first_name, 'fr'),
  );

  const allAnnualResults = computeAnnualResults(students, disciplines, grades as never);

  sortedStudents.forEach((student, idx) => {
    if (idx > 0) doc.addPage();

    const studentName = formatStudentName(student);
    const matricule = student.matricule ? `Matr: ${student.matricule}` : '';
    let y = addHeader(doc, est, 'Bilan annuel', `${studentName}${matricule ? '  ' + matricule : ''}`);
    y += 2;

    const disciplineRows = sortedDisciplines.map((disc) => {
      const t1Grade = grades.find((g) => g.student_id === student.id && g.discipline_id === disc.id && g.trimester === 1);
      const t2Grade = grades.find((g) => g.student_id === student.id && g.discipline_id === disc.id && g.trimester === 2);
      const t3Grade = grades.find((g) => g.student_id === student.id && g.discipline_id === disc.id && g.trimester === 3);
      const t1 = t1Grade ? Number(t1Grade.note) : null;
      const t2 = t2Grade ? Number(t2Grade.note) : null;
      const t3 = t3Grade ? Number(t3Grade.note) : null;
      const notes = [t1, t2, t3].filter((n): n is number => n !== null);
      const avg = notes.length > 0 ? round2(notes.reduce((a, b) => a + b, 0) / notes.length) : null;
      return { name: disc.name, coef: disc.coefficient, t1, t2, t3, avg };
    });

    const trimesterAverages = [1, 2, 3].map((t) => {
      const tGrades = grades.filter((g) => g.student_id === student.id && g.trimester === t);
      if (tGrades.length === 0) return null;
      let totalPoints = 0;
      let totalCoeff = 0;
      tGrades.forEach((g) => {
        const disc = disciplines.find((d) => d.id === g.discipline_id);
        if (disc) {
          totalPoints += Number(g.note) * disc.coefficient;
          totalCoeff += disc.coefficient;
        }
      });
      return totalCoeff > 0 ? round2(totalPoints / totalCoeff) : null;
    });

    const completedTrimesters = trimesterAverages.filter((a): a is number => a !== null);
    const annualAverage = completedTrimesters.length > 0
      ? round2(completedTrimesters.reduce((a, b) => a + b, 0) / completedTrimesters.length)
      : null;

    const annualResult = allAnnualResults.find((r) => r.student.id === student.id);

    autoTable(doc, {
      startY: y,
      head: [['Discipline', 'Coef.', 'Trim. 1', 'Trim. 2', 'Trim. 3', 'Moy. Ann.', 'Points']],
      body: disciplineRows.map((r) => [
        r.name,
        r.coef.toString(),
        r.t1 !== null ? formatNote(r.t1) : '-',
        r.t2 !== null ? formatNote(r.t2) : '-',
        r.t3 !== null ? formatNote(r.t3) : '-',
        r.avg !== null ? formatNote(r.avg) : '-',
        r.avg !== null ? formatNote(round2(r.avg * r.coef)) : '-',
      ]),
      theme: 'grid',
      headStyles: { fillColor: COLORS.red, textColor: [255, 255, 255], fontStyle: 'bold', fontSize: 8 },
      bodyStyles: { fontSize: 8, textColor: COLORS.dark },
      columnStyles: { 1: { halign: 'center' }, 2: { halign: 'center' }, 3: { halign: 'center' }, 4: { halign: 'center' }, 5: { halign: 'center' }, 6: { halign: 'center' } },
      margin: { left: 14, right: 14 },
      didParseCell: (data) => {
        if (data.section === 'body') {
          const colIdx = data.column.index;
          if (colIdx >= 2 && colIdx <= 5) {
            const val = data.cell.text[0];
            const num = parseFloat(val.replace(',', '.'));
            if (!isNaN(num)) {
              data.cell.styles.textColor = num >= 5 ? COLORS.green : COLORS.red;
            }
          }
        }
      },
    });

    // @ts-expect-error
    y = doc.lastAutoTable.finalY + 8;

    const boxWidth = pageWidth - 28;
    const boxHeight = 36;
    doc.setFillColor(...COLORS.lightGray);
    doc.setDrawColor(...COLORS.green);
    doc.setLineWidth(0.5);
    doc.roundedRect(14, y, boxWidth, boxHeight, 2, 2, 'FD');

    doc.setFontSize(9);
    doc.setFont('helvetica', 'bold');
    doc.setTextColor(...COLORS.dark);
    doc.text(`Moyenne Trim. 1: ${formatNote(trimesterAverages[0])}`, 20, y + 8);
    doc.text(`Moyenne Trim. 2: ${formatNote(trimesterAverages[1])}`, 20, y + 16);
    doc.text(`Moyenne Trim. 3: ${formatNote(trimesterAverages[2])}`, 20, y + 24);

    doc.text(`Moyenne Annuelle: ${formatNote(annualAverage)}`, pageWidth / 2, y + 8);
    const observation = annualAverage === null ? 'Non évalué' : annualAverage >= 5 ? 'Admis' : 'Insuffisant';
    doc.text(`Observation: ${observation}`, pageWidth / 2, y + 16);
    doc.text(`Rang: ${annualResult?.rank ? (annualResult.rank === 1 ? '1er' : `${annualResult.rank}e`) : '-'}`, pageWidth / 2, y + 24);

    y += boxHeight + 10;
    doc.setFontSize(9);
    doc.setFont('helvetica', 'bold');
    doc.text("L'enseignant", 30, y);
    doc.text('Le responsable', pageWidth - 60, y, { align: 'center' });
    doc.setDrawColor(...COLORS.mediumGray);
    doc.line(20, y + 14, 70, y + 14);
    doc.line(pageWidth - 90, y + 14, pageWidth - 30, y + 14);
    addFooter(doc, est, y + 20);
  });

  await savePdf(doc, 'Bulletins_Annuels_Tous.pdf');
}

export async function generateBulletinA5Blob(
  est: Establishment,
  result: StudentTrimesterResult,
  trimester: number,
  attendances: Attendance[] = [],
): Promise<Blob> {
  const doc = new jsPDF('p', 'mm', 'a5');
  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();

  doc.setFontSize(9);
  doc.setFont('helvetica', 'bold');
  doc.setTextColor(...COLORS.dark);
  doc.text('BURKINA FASO', pageWidth / 2, 10, { align: 'center' });
  doc.setFont('helvetica', 'italic');
  doc.setFontSize(6);
  doc.text('La patrie ou la mort, nous vaincrons !', pageWidth / 2, 15, { align: 'center' });

  doc.setDrawColor(...COLORS.red);
  doc.setLineWidth(0.6);
  doc.line(8, 18, pageWidth - 8, 18);

  doc.setFontSize(12);
  doc.setFont('helvetica', 'bold');
  doc.setTextColor(...COLORS.red);
  doc.text(est.name || 'Établissement', pageWidth / 2, 24, { align: 'center' });

  doc.setFontSize(7);
  doc.setFont('helvetica', 'normal');
  doc.setTextColor(...COLORS.dark);
  const info: string[] = [];
  if (est.address) info.push(est.address);
  info.push(`Année: ${est.school_year}`);
  doc.text(info.join('  -  '), pageWidth / 2, 29, { align: 'center' });

  doc.setDrawColor(...COLORS.green);
  doc.setLineWidth(0.4);
  doc.line(8, 32, pageWidth - 8, 32);

  doc.setFontSize(10);
  doc.setFont('helvetica', 'bold');
  doc.setTextColor(...COLORS.green);
  doc.text('BULLETIN DE NOTES', pageWidth / 2, 38, { align: 'center' });

  doc.setFontSize(7);
  doc.setFont('helvetica', 'normal');
  doc.setTextColor(...COLORS.dark);
  const studentName = formatStudentName(result.student);
  const matricule = result.student.matricule ? ` - Matr: ${result.student.matricule}` : '';
  doc.text(`Trimestre ${trimester}`, 8, 44);
  if (est.class_name) doc.text(`Classe: ${est.class_name}`, pageWidth / 2, 44, { align: 'center' });
  doc.text(`${studentName}${matricule}`, pageWidth - 8, 44, { align: 'right' });

  let y = 48;

  autoTable(doc, {
    startY: y,
    head: [['Discipline', 'Coef.', 'Note', 'Points']],
    body: result.grades.map((g) => [
      g.discipline.name,
      g.discipline.coefficient.toString(),
      g.note !== null ? formatNote(g.note) : '-',
      g.points !== null ? formatNote(g.points) : '-',
    ]),
    foot: [['TOTAL', result.totalCoefficients.toString(), '', formatNote(result.totalPoints)]],
    theme: 'grid',
    headStyles: { fillColor: COLORS.red, textColor: [255, 255, 255], fontStyle: 'bold', fontSize: 7 },
    footStyles: { fillColor: COLORS.lightGray, textColor: COLORS.dark, fontStyle: 'bold', fontSize: 7 },
    bodyStyles: { fontSize: 7, textColor: COLORS.dark },
    alternateRowStyles: { fillColor: [252, 252, 252] },
    columnStyles: {
      0: { cellWidth: 55 },
      1: { cellWidth: 18, halign: 'center' },
      2: { cellWidth: 22, halign: 'center' },
      3: { cellWidth: 22, halign: 'center' },
    },
    margin: { left: 8, right: 8 },
  });

  // @ts-expect-error
  y = doc.lastAutoTable.finalY + 5;

  const boxWidth = pageWidth - 16;
  const boxHeight = 22;
  doc.setFillColor(...COLORS.lightGray);
  doc.setDrawColor(...COLORS.green);
  doc.setLineWidth(0.4);
  doc.roundedRect(8, y, boxWidth, boxHeight, 2, 2, 'FD');

  doc.setFontSize(7);
  doc.setFont('helvetica', 'bold');
  doc.setTextColor(...COLORS.dark);
  doc.text(`Moyenne: ${formatNote(result.average)}`, 12, y + 6);
  doc.text(`Rang: ${result.rank ? result.rank + (result.rank === 1 ? 'er' : 'e') : '-'}`, 12, y + 12);
  doc.text(`Total Coef: ${result.totalCoefficients}`, 12, y + 18);

  doc.text(`Total Points: ${formatNote(result.totalPoints)}`, pageWidth / 2 + 4, y + 6);
  const observation = result.average === null ? 'Non évalué' : result.average >= 5 ? 'Admis' : 'Insuffisant';
  doc.text(`Observation: ${observation}`, pageWidth / 2 + 4, y + 12);
  const attTotals = computeAttendanceTotals(attendances, result.student.id, trimester);
  doc.text(formatTotalsLine(attTotals), pageWidth / 2 + 4, y + 18);

  y += boxHeight + 8;

  doc.setFontSize(7);
  doc.setFont('helvetica', 'bold');
  doc.text("L'enseignant", 16, y);
  doc.text('Le responsable', pageWidth - 24, y, { align: 'center' });
  doc.setDrawColor(...COLORS.mediumGray);
  doc.line(10, y + 8, 36, y + 8);
  doc.line(pageWidth - 38, y + 8, pageWidth - 10, y + 8);

  doc.setFontSize(6);
  doc.setFont('helvetica', 'normal');
  doc.setTextColor(...COLORS.mediumGray);
  doc.text(`${est.name || 'SOLLE'} - ${est.school_year}`, pageWidth / 2, pageHeight - 5, { align: 'center' });

  return doc.output('blob');
}

export async function shareBulletinWhatsApp(
  est: Establishment,
  result: StudentTrimesterResult,
  trimester: number,
  attendances: Attendance[] = [],
): Promise<void> {
  const blob = await generateBulletinA5Blob(est, result, trimester, attendances);
  const fileName = `Bulletin_${result.student.last_name}_${result.student.first_name}_T${trimester}.pdf`;
  const file = new File([blob], fileName, { type: 'application/pdf' });
  const studentFullName = `${result.student.first_name} ${result.student.last_name}`;
  const message = `Bonjour, voici le bulletin de ${studentFullName} — ${est.name || ''}`;

  const nav = navigator as Navigator & {
    canShare?: (data: { files?: File[] }) => boolean;
    share?: (data: { files?: File[]; text?: string; title?: string }) => Promise<void>;
  };

  if (nav.canShare && nav.canShare({ files: [file] }) && nav.share) {
    try {
      await nav.share({ files: [file], text: message, title: `Bulletin - ${studentFullName}` });
      return;
    } catch {
      // fall through to download fallback
    }
  }

  await saveFile({ blob, fileName });
  const waUrl = `https://wa.me/?text=${encodeURIComponent(message)}`;
  window.open(waUrl, '_blank', 'noopener,noreferrer');
}

export async function generateSynopticDisciplinePDF(
  est: Establishment,
  disciplines: Discipline[],
  students: Student[],
  grades: { student_id: string; discipline_id: string; trimester: number; note: number }[],
  trimester: number,
) {
  const doc = new jsPDF('l', 'mm', 'a4');
  const rows = disciplines.map((discipline) => {
    const values = { belowM: 0, belowF: 0, belowT: 0, passM: 0, passF: 0, passT: 0 };
    grades
      .filter((grade) => grade.discipline_id === discipline.id && grade.trimester === trimester)
      .forEach((grade) => {
        const student = students.find((item) => item.id === grade.student_id);
        const female = student?.sex === 'F';
        const passing = Number(grade.note) >= 5;
        if (passing) {
          female ? values.passF++ : values.passM++;
          values.passT++;
        } else {
          female ? values.belowF++ : values.belowM++;
          values.belowT++;
        }
      });
    return [discipline.name, values.belowM, values.belowF, values.belowT, values.passM, values.passF, values.passT];
  });
  const totals = rows.reduce<number[]>((sum, row) => {
    row.slice(1).forEach((value, index) => { sum[index] += Number(value); });
    return sum;
  }, [0, 0, 0, 0, 0, 0]);

  const pageWidth = doc.internal.pageSize.getWidth();
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(14);
  doc.setTextColor(...COLORS.red);
  doc.text(est.name || 'Établissement', pageWidth / 2, 14, { align: 'center' });
  doc.setFontSize(11);
  doc.setTextColor(...COLORS.dark);
  doc.text(`Tableau synoptique des moyennes — Trimestre ${trimester}`, pageWidth / 2, 22, { align: 'center' });
  doc.setFontSize(8);
  doc.setFont('helvetica', 'normal');
  doc.text(`Année scolaire : ${est.school_year}  —  Classe : ${est.class_name || '-'}`, pageWidth / 2, 28, { align: 'center' });

  autoTable(doc, {
    startY: 34,
    head: [
      ['Discipline', { content: 'Notes 0 à 4,99', colSpan: 3 }, { content: 'Notes 5 à 10', colSpan: 3 }],
      ['', 'G', 'F', 'T', 'G', 'F', 'T'],
    ],
    body: rows,
    foot: [['TOTAL', ...totals]],
    theme: 'grid',
    headStyles: { fillColor: COLORS.red, textColor: [255, 255, 255], fontStyle: 'bold', fontSize: 9, halign: 'center' },
    bodyStyles: { fontSize: 9, textColor: COLORS.dark },
    footStyles: { fillColor: COLORS.lightGray, textColor: COLORS.dark, fontStyle: 'bold', fontSize: 9 },
    columnStyles: { 0: { cellWidth: 65 }, 1: { halign: 'center' }, 2: { halign: 'center' }, 3: { halign: 'center' }, 4: { halign: 'center' }, 5: { halign: 'center' }, 6: { halign: 'center' } },
    margin: { left: 14, right: 14 },
  });

  addFooter(doc, est, doc.internal.pageSize.getHeight() - 15);
  await savePdf(doc, `Tableau_Synoptique_Moyennes_T${trimester}.pdf`);
}

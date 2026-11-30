import type { Discipline, Student, Grade } from './db';

export interface StudentGradeInfo {
  discipline: Discipline;
  note: number | null;
  points: number | null;
}

export interface StudentTrimesterResult {
  student: Student;
  grades: StudentGradeInfo[];
  totalCoefficients: number;
  totalPoints: number;
  average: number | null;
  rank: number | null;
}

export interface DisciplineStat {
  discipline: Discipline;
  students: {
    student: Student;
    note: number;
    points: number;
    rank: number;
  }[];
  classAverage: number | null;
  bestNote: number | null;
  worstNote: number | null;
  evaluatedCount: number;
  passingCount: number;
  failingCount: number;
  passRate: number | null;
}

export function round2(value: number): number {
  return Math.round((value + Number.EPSILON) * 100) / 100;
}

export function formatNote(value: number | null): string {
  if (value === null || isNaN(value)) return '-';
  return value.toFixed(2).replace('.', ',');
}

export function computeTrimesterResults(
  students: Student[],
  disciplines: Discipline[],
  grades: Grade[],
  trimester: number,
): StudentTrimesterResult[] {
  const trimesterGrades = grades.filter((g) => g.trimester === trimester);

  const results: StudentTrimesterResult[] = students.map((student) => {
    const studentGrades: StudentGradeInfo[] = disciplines.map((disc) => {
      const grade = trimesterGrades.find(
        (g) => g.student_id === student.id && g.discipline_id === disc.id,
      );
      const note = grade ? Number(grade.note) : null;
      const points = note !== null ? round2(note * disc.coefficient) : null;
      return { discipline: disc, note, points };
    });

    const graded = studentGrades.filter((g) => g.note !== null);
    const totalCoefficients = graded.reduce((sum, g) => sum + g.discipline.coefficient, 0);
    const totalPoints = graded.reduce((sum, g) => sum + (g.points ?? 0), 0);
    const average = totalCoefficients > 0 ? round2(totalPoints / totalCoefficients) : null;

    return {
      student,
      grades: studentGrades,
      totalCoefficients,
      totalPoints: round2(totalPoints),
      average,
      rank: null,
    };
  });

  const ranked = results
    .filter((r) => r.average !== null)
    .sort((a, b) => (b.average ?? 0) - (a.average ?? 0));

  let currentRank = 1;
  let prevAverage: number | null = null;

  ranked.forEach((r, idx) => {
    if (prevAverage !== null && r.average === prevAverage) {
      r.rank = currentRank;
    } else {
      currentRank = idx + 1;
      r.rank = currentRank;
    }
    prevAverage = r.average;
  });

  results.forEach((r) => {
    if (r.average === null) r.rank = null;
  });

  return results;
}

export function computeDisciplineStats(
  students: Student[],
  disciplines: Discipline[],
  grades: Grade[],
  trimester: number,
): DisciplineStat[] {
  const trimesterGrades = grades.filter((g) => g.trimester === trimester);

  return disciplines.map((disc) => {
    const studentNotes: { student: Student; note: number; points: number; rank: number }[] = [];

    students.forEach((student) => {
      const grade = trimesterGrades.find(
        (g) => g.student_id === student.id && g.discipline_id === disc.id,
      );
      if (grade) {
        studentNotes.push({
          student,
          note: Number(grade.note),
          points: round2(Number(grade.note) * disc.coefficient),
          rank: 0,
        });
      }
    });

    studentNotes.sort((a, b) => b.note - a.note);

    let currentRank = 1;
    let prevNote: number | null = null;
    studentNotes.forEach((entry, idx) => {
      if (prevNote !== null && entry.note === prevNote) {
        entry.rank = currentRank;
      } else {
        currentRank = idx + 1;
        entry.rank = currentRank;
      }
      prevNote = entry.note;
    });

    const notes = studentNotes.map((s) => s.note);
    const classAverage = notes.length > 0 ? round2(notes.reduce((a, b) => a + b, 0) / notes.length) : null;
    const bestNote = notes.length > 0 ? Math.max(...notes) : null;
    const worstNote = notes.length > 0 ? Math.min(...notes) : null;
    const passingCount = notes.filter((n) => n >= 5).length;
    const failingCount = notes.filter((n) => n < 5).length;
    const passRate = notes.length > 0 ? round2((passingCount / notes.length) * 100) : null;

    return {
      discipline: disc,
      students: studentNotes,
      classAverage,
      bestNote,
      worstNote,
      evaluatedCount: notes.length,
      passingCount,
      failingCount,
      passRate,
    };
  });
}

export interface AnnualResult {
  student: Student;
  trimesterAverages: (number | null)[];
  annualAverage: number | null;
  rank: number | null;
}

export function computeAnnualResults(
  students: Student[],
  disciplines: Discipline[],
  grades: Grade[],
): AnnualResult[] {
  const results: AnnualResult[] = students.map((student) => {
    const trimesterAverages: (number | null)[] = [1, 2, 3].map((t) => {
      const trimesterGrades = grades.filter(
        (g) => g.student_id === student.id && g.trimester === t,
      );
      if (trimesterGrades.length === 0) return null;

      let totalPoints = 0;
      let totalCoeff = 0;
      trimesterGrades.forEach((g) => {
        const disc = disciplines.find((d) => d.id === g.discipline_id);
        if (disc) {
          totalPoints += Number(g.note) * disc.coefficient;
          totalCoeff += disc.coefficient;
        }
      });
      return totalCoeff > 0 ? round2(totalPoints / totalCoeff) : null;
    });

    const completedTrimesters = trimesterAverages.filter((a): a is number => a !== null);
    const annualAverage =
      completedTrimesters.length > 0
        ? round2(completedTrimesters.reduce((a, b) => a + b, 0) / completedTrimesters.length)
        : null;

    return { student, trimesterAverages, annualAverage, rank: null };
  });

  const ranked = results
    .filter((r) => r.annualAverage !== null)
    .sort((a, b) => (b.annualAverage ?? 0) - (a.annualAverage ?? 0));

  let currentRank = 1;
  let prevAvg: number | null = null;
  ranked.forEach((r, idx) => {
    if (prevAvg !== null && r.annualAverage === prevAvg) {
      r.rank = currentRank;
    } else {
      currentRank = idx + 1;
      r.rank = currentRank;
    }
    prevAvg = r.annualAverage;
  });

  return results;
}

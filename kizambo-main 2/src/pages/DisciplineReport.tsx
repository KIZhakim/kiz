import { useState } from 'react';
import { useData } from '@/context/DataContext';
import { BarChart3, Download, DownloadCloud } from 'lucide-react';
import { computeDisciplineStats, formatNote } from '@/lib/calculations';
import { generateDisciplineReportPDF, generateAllDisciplineReportsPDF, generateSynopticDisciplinePDF } from '@/lib/pdf';
import type { Establishment } from '@/lib/db';

interface Props {
  trimester: number;
}

export default function DisciplineReport({ trimester }: Props) {
  const { establishment, disciplines, students, grades } = useData();
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [downloading, setDownloading] = useState(false);
  const [synopticDownloading, setSynopticDownloading] = useState(false);

  const est = establishment as Establishment | null;

  const stats = computeDisciplineStats(students, disciplines, grades, trimester);
  const selectedStat = stats.find((s) => s.discipline.id === selectedId) || stats[0];

  async function handleDownloadAll() {
    if (!est) return;
    setDownloading(true);
    try {
      await generateAllDisciplineReportsPDF(est, stats, trimester);
    } finally {
      setDownloading(false);
    }
  }

  async function handleDownloadOne() {
    if (!est || !selectedStat) return;
    await generateDisciplineReportPDF(est, selectedStat, trimester);
  }

  async function handleDownloadSynoptic() {
    if (!est) return;
    setSynopticDownloading(true);
    try {
      await generateSynopticDisciplinePDF(est, disciplines, students, grades, trimester);
    } finally {
      setSynopticDownloading(false);
    }
  }

  const synopticRows = disciplines.map((discipline) => {
    const disciplineGrades = grades.filter((grade) => grade.discipline_id === discipline.id && grade.trimester === trimester);
    const below: Record<'M' | 'F' | 'T', number> = { M: 0, F: 0, T: 0 };
    const passing: Record<'M' | 'F' | 'T', number> = { M: 0, F: 0, T: 0 };
    disciplineGrades.forEach((grade) => {
      const student = students.find((item) => item.id === grade.student_id);
      const gender = student?.sex === 'F' ? 'F' : 'M';
      const bucket = Number(grade.note) < 5 ? below : passing;
      bucket[gender] += 1;
      bucket.T += 1;
    });
    return { discipline, below, passing };
  });

  return (
    <div className="space-y-4 max-w-6xl mx-auto">
      {!est && (
        <div className="flex items-center gap-2 p-3 rounded-lg bg-yellow-50 text-yellow-700 text-sm border border-yellow-200">
          <BarChart3 className="w-4 h-4 flex-shrink-0" />
          <span>Configurez d'abord votre établissement (page Établissement) pour générer les rapports.</span>
        </div>
      )}

      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="p-2.5 rounded-xl bg-gradient-to-br from-yellow-400 to-yellow-600 text-white shadow-md">
            <BarChart3 className="w-5 h-5" />
          </div>
          <div>
            <h3 className="text-lg font-bold text-gray-800">Moyennes par discipline - Trimestre {trimester}</h3>
            <p className="text-sm text-gray-500">{stats.length} disciplines</p>
          </div>
        </div>
        <button
          onClick={handleDownloadAll}
          disabled={!est || downloading}
          className="flex items-center gap-2 px-5 py-2.5 rounded-lg bg-red-700 text-white font-semibold hover:bg-red-800 disabled:opacity-50 transition-colors shadow-md"
        >
          {downloading ? (
            <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-white" />
          ) : (
            <DownloadCloud className="w-5 h-5" />
          )}
          Télécharger toutes les disciplines PDF
        </button>
      </div>

      {/* Synoptic summary */}
      <div className="bg-white rounded-2xl shadow-sm border border-gray-200 overflow-hidden">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 px-5 py-3 bg-gray-50 border-b border-gray-200">
          <div>
            <h4 className="font-bold text-gray-800">Tableau synoptique récapitulatif</h4>
            <p className="text-xs text-gray-500">Effectif des élèves par tranche de notes — Garçons, Filles, Total</p>
          </div>
          <button
            onClick={handleDownloadSynoptic}
            disabled={!est || synopticDownloading}
            className="flex items-center justify-center gap-2 px-4 py-2 rounded-lg bg-red-700 text-white text-sm font-semibold hover:bg-red-800 disabled:opacity-50 transition-colors"
          >
            {synopticDownloading ? <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white" /> : <Download className="w-4 h-4" />}
            PDF du tableau
          </button>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[780px] text-xs">
            <thead>
              <tr className="bg-gray-50 border-b border-gray-200">
                <th rowSpan={2} className="px-3 py-2 text-left font-semibold text-gray-600 border-r border-gray-200">Discipline</th>
                <th colSpan={3} className="px-3 py-2 text-center font-semibold text-gray-600 border-r border-gray-200">Notes 0 à 4,99</th>
                <th colSpan={3} className="px-3 py-2 text-center font-semibold text-gray-600">Notes 5 à 10</th>
              </tr>
              <tr className="bg-gray-50 border-b border-gray-200 text-gray-500">
                {['G', 'F', 'T', 'G', 'F', 'T'].map((label, index) => <th key={`${label}-${index}`} className={`px-3 py-2 text-center ${label === 'F' ? 'text-red-700' : label === 'T' ? 'text-gray-950 font-black' : 'text-gray-950'}`}>{label}</th>)}
              </tr>
            </thead>
            <tbody>
              {synopticRows.map(({ discipline, below, passing }) => (
                <tr key={discipline.id} className="border-b border-gray-100 last:border-0 hover:bg-gray-50">
                  <td className="px-3 py-2 font-medium text-gray-800 border-r border-gray-100">{discipline.name}</td>
                  {[below.M, below.F, below.T, passing.M, passing.F, passing.T].map((value, index) => (
                    <td key={index} className={`px-3 py-2 text-center ${index === 1 || index === 4 ? 'text-red-700' : index === 2 || index === 5 ? 'font-black text-gray-950' : 'text-gray-950'}`}>{value}</td>
                  ))}
                </tr>
              ))}
              <tr className="bg-gray-100 font-bold text-gray-800">
                <td className="px-3 py-2 border-r border-gray-200">TOTAL</td>
                {[0, 1, 2, 3, 4, 5].map((index) => {
                  const value = synopticRows.reduce((sum, row) => sum + [row.below.M, row.below.F, row.below.T, row.passing.M, row.passing.F, row.passing.T][index], 0);
                  return <td key={index} className={`px-3 py-2 text-center ${index === 1 || index === 4 ? 'text-red-700' : 'text-gray-950'}`}>{value}</td>;
                })}
              </tr>
            </tbody>
          </table>
        </div>
      </div>

      {/* Discipline selector */}
      <div className="flex flex-wrap gap-2">
        {stats.map((stat) => (
          <button
            key={stat.discipline.id}
            onClick={() => setSelectedId(stat.discipline.id)}
            className={`px-4 py-2 rounded-lg text-sm font-medium transition-all ${
              (selectedStat?.discipline.id === stat.discipline.id)
                ? 'bg-red-700 text-white shadow-md'
                : 'bg-white border border-gray-200 text-gray-700 hover:border-red-300'
            }`}
          >
            {stat.discipline.name}
            {stat.classAverage !== null && (
              <span className={`ml-2 text-xs ${selectedStat?.discipline.id === stat.discipline.id ? 'text-red-200' : 'text-gray-400'}`}>
                {formatNote(stat.classAverage)}
              </span>
            )}
          </button>
        ))}
      </div>

      {/* Selected discipline detail */}
      {selectedStat && (
        <div className="space-y-4">
          {/* Stats cards */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
            <StatCard label="Moyenne classe" value={formatNote(selectedStat.classAverage)} color="text-red-700" />
            <StatCard label="Meilleure note" value={formatNote(selectedStat.bestNote)} color="text-green-700" />
            <StatCard label="Plus faible" value={formatNote(selectedStat.worstNote)} color="text-red-600" />
            <StatCard label="Taux réussite" value={selectedStat.passRate !== null ? `${formatNote(selectedStat.passRate)}%` : '-'} color="text-yellow-600" />
          </div>

          {/* Pass/fail summary */}
          <div className="grid grid-cols-3 gap-3">
            <div className="bg-white rounded-xl border border-gray-200 p-4 text-center">
              <p className="text-2xl font-black text-gray-800">{selectedStat.evaluatedCount}</p>
              <p className="text-xs text-gray-500 mt-1">Évalués</p>
            </div>
            <div className="bg-white rounded-xl border border-green-200 p-4 text-center">
              <p className="text-2xl font-black text-green-700">{selectedStat.passingCount}</p>
              <p className="text-xs text-gray-500 mt-1">Ont la moyenne</p>
            </div>
            <div className="bg-white rounded-xl border border-red-200 p-4 text-center">
              <p className="text-2xl font-black text-red-600">{selectedStat.failingCount}</p>
              <p className="text-xs text-gray-500 mt-1">N'ont pas la moyenne</p>
            </div>
          </div>

          {/* Gender breakdown */}
          {(() => {
            const evalStudents = selectedStat.students;
            const girlsPassing = evalStudents.filter((s) => s.student.sex === 'F' && s.note >= 5).length;
            const boysPassing = evalStudents.filter((s) => s.student.sex === 'M' && s.note >= 5).length;
            const girlsFailing = evalStudents.filter((s) => s.student.sex === 'F' && s.note < 5).length;
            const boysFailing = evalStudents.filter((s) => s.student.sex === 'M' && s.note < 5).length;
            return (
              <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
                <div className="bg-white rounded-xl border border-pink-200 p-4 text-center">
                  <div className="flex items-center justify-center gap-1.5 mb-1">
                    <span className="text-xs font-medium text-pink-600 uppercase tracking-wider">Filles ont la moyenne</span>
                  </div>
                  <p className="text-2xl font-black text-pink-600">{girlsPassing}</p>
                </div>
                <div className="bg-white rounded-xl border border-blue-200 p-4 text-center">
                  <div className="flex items-center justify-center gap-1.5 mb-1">
                    <span className="text-xs font-medium text-blue-600 uppercase tracking-wider">Garçons ont la moyenne</span>
                  </div>
                  <p className="text-2xl font-black text-blue-600">{boysPassing}</p>
                </div>
                <div className="bg-red-50 rounded-xl border border-red-200 p-4 text-center">
                  <div className="flex items-center justify-center gap-1.5 mb-1">
                    <span className="text-xs font-medium text-red-600 uppercase tracking-wider">Filles n'ont pas la moyenne</span>
                  </div>
                  <p className="text-2xl font-black text-red-600">{girlsFailing}</p>
                </div>
                <div className="bg-red-50 rounded-xl border border-red-200 p-4 text-center">
                  <div className="flex items-center justify-center gap-1.5 mb-1">
                    <span className="text-xs font-medium text-red-600 uppercase tracking-wider">Garçons n'ont pas la moyenne</span>
                  </div>
                  <p className="text-2xl font-black text-red-600">{boysFailing}</p>
                </div>
              </div>
            );
          })()}

          {/* Student table */}
          <div className="bg-white rounded-2xl shadow-sm border border-gray-200 overflow-hidden">
            <div className="flex items-center justify-between px-5 py-3 bg-gray-50 border-b border-gray-200">
              <h4 className="font-bold text-gray-800">
                {selectedStat.discipline.name} (Coef. {selectedStat.discipline.coefficient})
              </h4>
              <button
                onClick={handleDownloadOne}
                disabled={!est}
                className="flex items-center gap-2 px-4 py-1.5 rounded-lg bg-gray-100 hover:bg-red-700 hover:text-white text-sm font-medium transition-all disabled:opacity-50"
              >
                <Download className="w-4 h-4" />
                PDF
              </button>
            </div>
            {selectedStat.students.length === 0 ? (
              <div className="p-8 text-center text-gray-400">
                <BarChart3 className="w-10 h-10 mx-auto mb-2 opacity-30" />
                <p>Aucune note saisie pour cette discipline.</p>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead>
                    <tr className="bg-gray-50 border-b border-gray-200">
                      <th className="text-left px-5 py-2.5 text-xs font-semibold text-gray-500 uppercase">Rang</th>
                      <th className="text-left px-5 py-2.5 text-xs font-semibold text-gray-500 uppercase">Élève</th>
                      <th className="text-center px-5 py-2.5 text-xs font-semibold text-gray-500 uppercase">Note</th>
                      <th className="text-center px-5 py-2.5 text-xs font-semibold text-gray-500 uppercase">Coef.</th>
                      <th className="text-center px-5 py-2.5 text-xs font-semibold text-gray-500 uppercase">Points</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100">
                    {selectedStat.students.map((s) => (
                      <tr key={s.student.id} className="hover:bg-gray-50 transition-colors">
                        <td className="px-5 py-2.5">
                          <span className={`inline-flex items-center justify-center w-7 h-7 rounded-full text-xs font-bold ${
                            s.rank === 1 ? 'bg-yellow-100 text-yellow-700' : 'bg-gray-100 text-gray-600'
                          }`}>
                            {s.rank === 1 ? '1er' : `${s.rank}e`}
                          </span>
                        </td>
                        <td className="px-5 py-2.5 font-medium text-gray-800">
                          {s.student.last_name} {s.student.first_name} {s.student.sex && <span className={`text-xs ${s.student.sex === 'M' ? 'text-blue-600' : 'text-pink-600'}`}>{s.student.sex === 'M' ? '(M)' : '(F)'}</span>}
                        </td>
                        <td className="px-5 py-2.5 text-center">
                          <span className={`font-semibold ${s.note >= 5 ? 'text-green-700' : 'text-red-600'}`}>
                            {formatNote(s.note)}
                          </span>
                        </td>
                        <td className="px-5 py-2.5 text-center text-gray-500">{selectedStat.discipline.coefficient}</td>
                        <td className="px-5 py-2.5 text-center font-semibold text-gray-700">{formatNote(s.points)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

function StatCard({ label, value, color }: { label: string; value: string; color: string }) {
  return (
    <div className="bg-white rounded-xl border border-gray-200 p-4">
      <p className="text-xs text-gray-500 uppercase tracking-wider">{label}</p>
      <p className={`text-2xl font-black mt-1 ${color}`}>{value}</p>
    </div>
  );
}

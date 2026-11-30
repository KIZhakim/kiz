import { useState } from 'react';
import { useData } from '@/context/DataContext';
import { Trophy, Download, FileSpreadsheet, Award } from 'lucide-react';
import {
  computeTrimesterResults,
  computeAnnualResults,
  formatNote,
} from '@/lib/calculations';
import {
  generateRankingPDF,
  generateAnnualRankingPDF,
  exportRankingExcel,
  exportAnnualRankingExcel,
} from '@/lib/pdf';
import type { Establishment } from '@/lib/db';

interface Props {
  trimester?: number;
  annual?: boolean;
}

export default function Ranking({ trimester, annual }: Props) {
  const { establishment, disciplines, students, grades } = useData();
  const [downloading, setDownloading] = useState<string | null>(null);

  const est = establishment as Establishment | null;

  async function handleAction(key: string, fn: () => Promise<void>) {
    if (!est) return;
    setDownloading(key);
    try {
      await fn();
    } finally {
      setDownloading(null);
    }
  }

  if (annual) {
    const results = computeAnnualResults(students, disciplines, grades);
    const ranked = results
      .filter((r) => r.annualAverage !== null)
      .sort((a, b) => (b.annualAverage ?? 0) - (a.annualAverage ?? 0));

    return (
      <div className="space-y-4 max-w-5xl mx-auto">
        {!est && (
          <div className="flex items-center gap-2 p-3 rounded-lg bg-yellow-50 text-yellow-700 text-sm border border-yellow-200">
            <Trophy className="w-4 h-4 flex-shrink-0" />
            <span>Configurez d'abord votre établissement (page Établissement) pour générer les classements.</span>
          </div>
        )}

        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-xl bg-gradient-to-br from-green-500 to-green-700 text-white shadow-md">
              <Award className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-lg font-bold text-gray-800">Classement annuel</h3>
              <p className="text-sm text-gray-500">{ranked.length} élèves classés</p>
            </div>
          </div>
          <div className="flex gap-2">
            <button
              onClick={() => handleAction('excel-annual', () =>
                exportAnnualRankingExcel(
                  est!,
                  students,
                  disciplines,
                  grades.map((g) => ({ student_id: g.student_id, discipline_id: g.discipline_id, trimester: g.trimester, note: Number(g.note) })),
                ),
              )}
              disabled={!est || downloading === 'excel-annual'}
              className="flex items-center gap-2 px-4 py-2.5 rounded-lg bg-green-600 text-white font-semibold hover:bg-green-700 disabled:opacity-50 transition-colors shadow-sm"
            >
              {downloading === 'excel-annual' ? (
                <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-white" />
              ) : (
                <FileSpreadsheet className="w-5 h-5" />
              )}
              Excel
            </button>
            <button
              onClick={() => handleAction('pdf-annual', () => generateAnnualRankingPDF(est!, results))}
              disabled={!est || downloading === 'pdf-annual'}
              className="flex items-center gap-2 px-5 py-2.5 rounded-lg bg-red-700 text-white font-semibold hover:bg-red-800 disabled:opacity-50 transition-colors shadow-md"
            >
              {downloading === 'pdf-annual' ? (
                <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-white" />
              ) : (
                <Download className="w-5 h-5" />
              )}
              PDF
            </button>
          </div>
        </div>

        {/* Table */}
        <div className="bg-white rounded-2xl shadow-sm border border-gray-200 overflow-hidden">
          {ranked.length === 0 ? (
            <div className="p-8 text-center text-gray-400">
              <Trophy className="w-12 h-12 mx-auto mb-3 opacity-30" />
              <p>Aucune donnée pour le classement annuel.</p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead>
                  <tr className="bg-gray-50 border-b border-gray-200">
                    <th className="text-center px-4 py-3 text-xs font-semibold text-gray-500 uppercase">Rang</th>
                    <th className="text-left px-4 py-3 text-xs font-semibold text-gray-500 uppercase">Élève</th>
                    <th className="text-center px-4 py-3 text-xs font-semibold text-gray-500 uppercase">Trimestre 1</th>
                    <th className="text-center px-4 py-3 text-xs font-semibold text-gray-500 uppercase">Trimestre 2</th>
                    <th className="text-center px-4 py-3 text-xs font-semibold text-gray-500 uppercase">Trimestre 3</th>
                    <th className="text-center px-4 py-3 text-xs font-semibold text-red-700 uppercase">Moy. Annuelle</th>
                    <th className="text-left px-4 py-3 text-xs font-semibold text-gray-500 uppercase">Observations</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {ranked.map((r) => (
                    <tr key={r.student.id} className="hover:bg-gray-50 transition-colors">
                      <td className="px-4 py-3 text-center">
                        <span className={`inline-flex items-center justify-center w-8 h-8 rounded-full text-sm font-bold ${
                          r.rank === 1 ? 'bg-yellow-100 text-yellow-700' :
                          r.rank === 2 ? 'bg-gray-200 text-gray-700' :
                          r.rank === 3 ? 'bg-orange-100 text-orange-700' :
                          'bg-gray-100 text-gray-500'
                        }`}>
                          {r.rank === 1 ? '1er' : `${r.rank}e`}
                        </span>
                      </td>
                      <td className="px-4 py-3 font-medium text-gray-800">
                        {r.student.last_name} {r.student.first_name} {r.student.sex && <span className={`text-xs ${r.student.sex === 'M' ? 'text-blue-600' : 'text-pink-600'}`}>{r.student.sex === 'M' ? '(M)' : '(F)'}</span>}
                      </td>
                      {[0, 1, 2].map((i) => (
                        <td key={i} className="px-4 py-3 text-center">
                          <span className={`text-sm font-medium ${
                            r.trimesterAverages[i] !== null && r.trimesterAverages[i] >= 5 ? 'text-green-700' : 'text-gray-500'
                          }`}>
                            {formatNote(r.trimesterAverages[i])}
                          </span>
                        </td>
                      ))}
                      <td className="px-4 py-3 text-center">
                        <span className={`text-lg font-black ${r.annualAverage !== null && r.annualAverage >= 5 ? 'text-green-700' : 'text-red-600'}`}>
                          {formatNote(r.annualAverage)}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-sm text-gray-600 max-w-[200px]">
                        {r.student.observation || '-'}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    );
  }

  // Trimester ranking
  const results = computeTrimesterResults(students, disciplines, grades, trimester!);
  const ranked = results
    .filter((r) => r.average !== null)
    .sort((a, b) => (b.average ?? 0) - (a.average ?? 0));

  return (
    <div className="space-y-4 max-w-5xl mx-auto">
      {!est && (
        <div className="flex items-center gap-2 p-3 rounded-lg bg-yellow-50 text-yellow-700 text-sm border border-yellow-200">
          <Trophy className="w-4 h-4 flex-shrink-0" />
          <span>Configurez d'abord votre établissement (page Établissement) pour générer les classements.</span>
        </div>
      )}

      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="p-2.5 rounded-xl bg-gradient-to-br from-red-500 to-red-700 text-white shadow-md">
            <Trophy className="w-5 h-5" />
          </div>
          <div>
            <h3 className="text-lg font-bold text-gray-800">Classement - Trimestre {trimester}</h3>
            <p className="text-sm text-gray-500">{ranked.length} élèves classés</p>
          </div>
        </div>
        <div className="flex gap-2">
          <button
            onClick={() => handleAction(`excel-t${trimester}`, () => exportRankingExcel(est!, results, trimester!))}
            disabled={!est || downloading === `excel-t${trimester}`}
            className="flex items-center gap-2 px-4 py-2.5 rounded-lg bg-green-600 text-white font-semibold hover:bg-green-700 disabled:opacity-50 transition-colors shadow-sm"
          >
            {downloading === `excel-t${trimester}` ? (
              <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-white" />
            ) : (
              <FileSpreadsheet className="w-5 h-5" />
            )}
            Excel
          </button>
          <button
            onClick={() => handleAction(`pdf-t${trimester}`, () => generateRankingPDF(est!, results, trimester!))}
            disabled={!est || downloading === `pdf-t${trimester}`}
            className="flex items-center gap-2 px-5 py-2.5 rounded-lg bg-red-700 text-white font-semibold hover:bg-red-800 disabled:opacity-50 transition-colors shadow-md"
          >
            {downloading === `pdf-t${trimester}` ? (
              <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-white" />
            ) : (
              <Download className="w-5 h-5" />
            )}
            PDF
          </button>
        </div>
      </div>

      {/* Table */}
      <div className="bg-white rounded-2xl shadow-sm border border-gray-200 overflow-hidden">
        {ranked.length === 0 ? (
          <div className="p-8 text-center text-gray-400">
            <Trophy className="w-12 h-12 mx-auto mb-3 opacity-30" />
            <p>Aucune donnée pour ce trimestre.</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="bg-gray-50 border-b border-gray-200">
                  <th className="text-center px-4 py-3 text-xs font-semibold text-gray-500 uppercase">Rang</th>
                  <th className="text-left px-4 py-3 text-xs font-semibold text-gray-500 uppercase">Élève</th>
                  <th className="text-center px-4 py-3 text-xs font-semibold text-gray-500 uppercase">Total Coef.</th>
                  <th className="text-center px-4 py-3 text-xs font-semibold text-gray-500 uppercase">Total Points</th>
                  <th className="text-center px-4 py-3 text-xs font-semibold text-red-700 uppercase">Moyenne</th>
                  <th className="text-center px-4 py-3 text-xs font-semibold text-gray-500 uppercase">Obs.</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {ranked.map((r) => (
                  <tr key={r.student.id} className="hover:bg-gray-50 transition-colors">
                    <td className="px-4 py-3 text-center">
                      <span className={`inline-flex items-center justify-center w-8 h-8 rounded-full text-sm font-bold ${
                        r.rank === 1 ? 'bg-yellow-100 text-yellow-700' :
                        r.rank === 2 ? 'bg-gray-200 text-gray-700' :
                        r.rank === 3 ? 'bg-orange-100 text-orange-700' :
                        'bg-gray-100 text-gray-500'
                      }`}>
                        {r.rank === 1 ? '1er' : `${r.rank}e`}
                      </span>
                    </td>
                    <td className="px-4 py-3 font-medium text-gray-800">
                      {r.student.last_name} {r.student.first_name} {r.student.sex && <span className={`text-xs ${r.student.sex === 'M' ? 'text-blue-600' : 'text-pink-600'}`}>{r.student.sex === 'M' ? '(M)' : '(F)'}</span>}
                    </td>
                    <td className="px-4 py-3 text-center text-gray-600">{r.totalCoefficients}</td>
                    <td className="px-4 py-3 text-center text-gray-700 font-medium">{formatNote(r.totalPoints)}</td>
                    <td className="px-4 py-3 text-center">
                      <span className={`text-lg font-black ${r.average !== null && r.average >= 5 ? 'text-green-700' : 'text-red-600'}`}>
                        {formatNote(r.average)}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-center">
                      <span className={`text-xs px-2 py-1 rounded-full font-medium ${
                        r.average !== null && r.average >= 5 ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-600'
                      }`}>
                        {r.average !== null && r.average >= 5 ? 'Admis' : 'Insuffisant'}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <p className="text-xs text-gray-400 text-center">
        En cas d'égalité, les deux élèves reçoivent le même rang. Le suivant saute au rang approprié.
      </p>
    </div>
  );
}

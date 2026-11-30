import { useState } from 'react';
import { useData } from '@/context/DataContext';
import { FileText, Download, DownloadCloud, Search } from 'lucide-react';
import { computeAnnualResults, formatNote } from '@/lib/calculations';
import { generateAnnualBulletinPDF, generateAllAnnualBulletinsPDF } from '@/lib/pdf';
import type { Establishment } from '@/lib/db';

export default function AnnualBulletins() {
  const { establishment, disciplines, students, grades } = useData();
  const [search, setSearch] = useState('');
  const [downloading, setDownloading] = useState(false);

  const est = establishment as Establishment | null;

  const results = computeAnnualResults(
    students,
    disciplines,
    grades.map((g) => ({ student_id: g.student_id, discipline_id: g.discipline_id, trimester: g.trimester, note: Number(g.note) })) as never,
  );

  const filtered = results.filter((r) => {
    const q = search.toLowerCase();
    return (
      r.student.last_name.toLowerCase().includes(q) ||
      r.student.first_name.toLowerCase().includes(q)
    );
  });

  async function handleDownloadAll() {
    if (!est) return;
    setDownloading(true);
    try {
      await generateAllAnnualBulletinsPDF(
        est,
        students,
        disciplines,
        grades.map((g) => ({ student_id: g.student_id, discipline_id: g.discipline_id, trimester: g.trimester, note: Number(g.note) })),
      );
    } finally {
      setDownloading(false);
    }
  }

  async function handleDownloadOne(studentId: string) {
    if (!est) return;
    const student = students.find((s) => s.id === studentId);
    if (!student) return;
    await generateAnnualBulletinPDF(
      est,
      student,
      disciplines,
      grades.map((g) => ({ student_id: g.student_id, discipline_id: g.discipline_id, trimester: g.trimester, note: Number(g.note) })),
    );
  }

  return (
    <div className="space-y-4 max-w-6xl mx-auto">
      {!est && (
        <div className="flex items-center gap-2 p-3 rounded-lg bg-yellow-50 text-yellow-700 text-sm border border-yellow-200">
          <FileText className="w-4 h-4 flex-shrink-0" />
          <span>Configurez d'abord votre établissement (page Établissement) pour générer les bulletins.</span>
        </div>
      )}

      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="p-2.5 rounded-xl bg-gradient-to-br from-green-500 to-green-700 text-white shadow-md">
            <FileText className="w-5 h-5" />
          </div>
          <div>
            <h3 className="text-lg font-bold text-gray-800">Bulletins annuels</h3>
            <p className="text-sm text-gray-500">{results.length} bulletins disponibles</p>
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
          Télécharger tous les bulletins annuels PDF
        </button>
      </div>

      {/* Search */}
      <div className="relative max-w-sm">
        <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
        <input
          type="text"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Rechercher un élève..."
          className="w-full pl-9 pr-4 py-2 rounded-lg border border-gray-300 focus:border-red-500 focus:ring-2 focus:ring-red-200 outline-none text-sm"
        />
      </div>

      {/* Bulletin cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {filtered.map((result) => (
          <div
            key={result.student.id}
            className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden hover:shadow-md transition-all"
          >
            {/* Card header */}
            <div className={`px-4 py-3 ${result.annualAverage !== null && result.annualAverage >= 5 ? 'bg-green-50 border-b border-green-200' : result.annualAverage !== null ? 'bg-red-50 border-b border-red-200' : 'bg-gray-50 border-b border-gray-200'}`}>
              <div className="flex items-center justify-between">
                <div>
                  <p className="font-bold text-gray-800">
                    {result.student.last_name} {result.student.first_name}{' '}
                    {result.student.sex && (
                      <span className={`text-sm font-medium ${result.student.sex === 'M' ? 'text-blue-600' : 'text-pink-600'}`}>
                        {result.student.sex === 'M' ? '(M)' : '(F)'}
                      </span>
                    )}
                  </p>
                  <p className="text-xs text-gray-500">{result.student.matricule || 'Pas de matricule'}</p>
                </div>
                <div className="text-right">
                  <p className={`text-2xl font-black ${result.annualAverage !== null && result.annualAverage >= 5 ? 'text-green-700' : result.annualAverage !== null ? 'text-red-600' : 'text-gray-400'}`}>
                    {formatNote(result.annualAverage)}
                  </p>
                  <p className="text-xs text-gray-500">
                    {result.rank ? (result.rank === 1 ? '1er' : `${result.rank}e`) : '-'}
                  </p>
                </div>
              </div>
            </div>

            {/* Trimester averages preview */}
            <div className="p-4 space-y-1.5">
              {[0, 1, 2].map((i) => (
                <div key={i} className="flex items-center justify-between text-sm">
                  <span className="text-gray-600">Trimestre {i + 1}</span>
                  <span className={`font-semibold ${result.trimesterAverages[i] !== null && result.trimesterAverages[i]! >= 5 ? 'text-green-700' : result.trimesterAverages[i] !== null ? 'text-red-600' : 'text-gray-400'}`}>
                    {formatNote(result.trimesterAverages[i])}
                  </span>
                </div>
              ))}
            </div>

            {/* Action */}
            <div className="px-4 pb-4">
              <button
                onClick={() => handleDownloadOne(result.student.id)}
                disabled={!est}
                className="w-full flex items-center justify-center gap-2 px-4 py-2 rounded-lg bg-gray-100 hover:bg-red-700 hover:text-white text-gray-700 font-medium text-sm transition-all disabled:opacity-50"
              >
                <Download className="w-4 h-4" />
                Télécharger le bulletin annuel PDF
              </button>
            </div>
          </div>
        ))}
      </div>

      {filtered.length === 0 && (
        <div className="text-center py-12 text-gray-400">
          <FileText className="w-12 h-12 mx-auto mb-3 opacity-30" />
          <p>Aucun bulletin.</p>
        </div>
      )}
    </div>
  );
}

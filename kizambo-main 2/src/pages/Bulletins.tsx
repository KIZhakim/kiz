import { useState } from 'react';
import { useData } from '@/context/DataContext';
import { FileText, Download, DownloadCloud, Search, MessageCircle } from 'lucide-react';
import { computeTrimesterResults, formatNote } from '@/lib/calculations';
import { generateBulletinPDF, generateAllBulletinsPDF, shareBulletinWhatsApp } from '@/lib/pdf';
import type { Establishment } from '@/lib/db';

interface Props {
  trimester: number;
}

export default function Bulletins({ trimester }: Props) {
  const { establishment, disciplines, students, grades, attendances } = useData();
  const [search, setSearch] = useState('');
  const [downloading, setDownloading] = useState(false);
  const [sharingId, setSharingId] = useState<string | null>(null);

  const est = establishment as Establishment | null;

  const results = computeTrimesterResults(students, disciplines, grades, trimester);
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
      await generateAllBulletinsPDF(
        est,
        students,
        disciplines,
        grades.map((g) => ({ student_id: g.student_id, discipline_id: g.discipline_id, trimester: g.trimester, note: Number(g.note) })),
        trimester,
      );
    } finally {
      setDownloading(false);
    }
  }

  async function handleDownloadOne(result: typeof results[number]) {
    if (!est) return;
    await generateBulletinPDF(est, result, trimester, attendances);
  }

  async function handleWhatsApp(result: typeof results[number]) {
    if (!est) return;
    setSharingId(result.student.id);
    try {
      await shareBulletinWhatsApp(est, result, trimester, attendances);
    } finally {
      setSharingId(null);
    }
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
            <h3 className="text-lg font-bold text-gray-800">Bulletins - Trimestre {trimester}</h3>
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
          Télécharger tous les bulletins PDF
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
            <div className={`px-4 py-3 ${result.average !== null && result.average >= 5 ? 'bg-green-50 border-b border-green-200' : result.average !== null ? 'bg-red-50 border-b border-red-200' : 'bg-gray-50 border-b border-gray-200'}`}>
              <div className="flex items-center justify-between">
                <div>
                  <p className="font-bold text-gray-800">{result.student.last_name} {result.student.first_name} {result.student.sex && <span className={`text-sm font-medium ${result.student.sex === 'M' ? 'text-blue-600' : 'text-pink-600'}`}>{result.student.sex === 'M' ? '(M)' : '(F)'}</span>}</p>
                  <p className="text-xs text-gray-500">{result.student.matricule || 'Pas de matricule'}</p>
                </div>
                <div className="text-right">
                  <p className={`text-2xl font-black ${result.average !== null && result.average >= 5 ? 'text-green-700' : result.average !== null ? 'text-red-600' : 'text-gray-400'}`}>
                    {formatNote(result.average)}
                  </p>
                  <p className="text-xs text-gray-500">
                    {result.rank ? (result.rank === 1 ? '1er' : `${result.rank}e`) : '-'}
                  </p>
                </div>
              </div>
            </div>

            {/* Grades preview */}
            <div className="p-4 space-y-1.5">
              {result.grades.slice(0, 4).map((g) => (
                <div key={g.discipline.id} className="flex items-center justify-between text-sm">
                  <span className="text-gray-600">{g.discipline.name}</span>
                  <span className={`font-semibold ${g.note !== null && g.note >= 5 ? 'text-green-700' : g.note !== null ? 'text-red-600' : 'text-gray-400'}`}>
                    {formatNote(g.note)}
                  </span>
                </div>
              ))}
              {result.grades.length > 4 && (
                <p className="text-xs text-gray-400 pt-1">+ {result.grades.length - 4} autres disciplines</p>
              )}
              {result.grades.length === 0 && (
                <p className="text-sm text-gray-400 text-center py-2">Aucune note saisie</p>
              )}
            </div>

            {/* Action */}
            <div className="px-4 pb-4 space-y-2">
              <button
                onClick={() => handleDownloadOne(result)}
                disabled={!est}
                className="w-full flex items-center justify-center gap-2 px-4 py-2 rounded-lg bg-gray-100 hover:bg-red-700 hover:text-white text-gray-700 font-medium text-sm transition-all disabled:opacity-50"
              >
                <Download className="w-4 h-4" />
                Télécharger le bulletin PDF
              </button>
              <button
                onClick={() => handleWhatsApp(result)}
                disabled={!est || sharingId === result.student.id}
                className="w-full flex items-center justify-center gap-2 px-4 py-2 rounded-lg bg-green-600 hover:bg-green-700 text-white font-medium text-sm transition-all disabled:opacity-50"
              >
                {sharingId === result.student.id ? (
                  <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white" />
                ) : (
                  <MessageCircle className="w-4 h-4" />
                )}
                Envoyer par WhatsApp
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

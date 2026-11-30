import { useState, useEffect, useCallback } from 'react';
import { useData } from '@/context/DataContext';
import { db, uid } from '@/lib/db';
import { PencilLine, Save, Check, AlertCircle, Download, Eraser } from 'lucide-react';
import { computeTrimesterResults, formatNote } from '@/lib/calculations';
import { generateGradeEntryPDF } from '@/lib/pdf';
import type { Establishment } from '@/lib/db';

interface Props {
  trimester: number;
}

export default function GradeEntry({ trimester }: Props) {
  const { establishment, disciplines, students, grades, refreshGrades } = useData();
  const [noteMap, setNoteMap] = useState<Record<string, string>>({});
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [hasChanges, setHasChanges] = useState(false);
  const [downloading, setDownloading] = useState(false);

  const est = establishment as Establishment | null;

  const sortedDisciplines = [...disciplines].sort((a, b) => a.display_order - b.display_order);

  const loadGrades = useCallback(() => {
    const map: Record<string, string> = {};
    grades
      .filter((g) => g.trimester === trimester)
      .forEach((g) => {
        map[`${g.student_id}_${g.discipline_id}`] = String(g.note);
      });
    setNoteMap(map);
    setHasChanges(false);
  }, [grades, trimester]);

  useEffect(() => {
    loadGrades();
  }, [loadGrades]);

  function handleNoteChange(studentId: string, disciplineId: string, value: string) {
    const key = `${studentId}_${disciplineId}`;
    const normalized = value.replace(',', '.');
    const num = parseFloat(normalized);
    if (normalized !== '' && (!isNaN(num) && num > 10)) return;
    setNoteMap((prev) => ({ ...prev, [key]: value }));
    setHasChanges(true);
  }

  async function saveAll() {
    setSaving(true);
    const newGrades: { id: string; student_id: string; discipline_id: string; trimester: number; note: number }[] = [];

    for (const [key, value] of Object.entries(noteMap)) {
      if (value === '' || value === undefined) continue;
      const num = parseFloat(value.replace(',', '.'));
      if (isNaN(num)) continue;
      const [studentId, disciplineId] = key.split('_');
      newGrades.push({
        id: uid(),
        student_id: studentId,
        discipline_id: disciplineId,
        trimester,
        note: Math.round(num * 100) / 100,
      });
    }

    await db.grades.where('trimester').equals(trimester).delete();

    if (newGrades.length > 0) {
      await db.grades.bulkAdd(newGrades);
    }

    await refreshGrades();
    setSaving(false);
    setSaved(true);
    setHasChanges(false);
    setTimeout(() => setSaved(false), 2500);
  }

  const results = computeTrimesterResults(students, sortedDisciplines, grades, trimester);

  async function handleDownloadPDF() {
    if (!est) return;
    setDownloading(true);
    try {
      await generateGradeEntryPDF(
        est,
        sortedDisciplines,
        students,
        grades.map((g) => ({ student_id: g.student_id, discipline_id: g.discipline_id, trimester: g.trimester, note: Number(g.note) })),
        trimester,
      );
    } finally {
      setDownloading(false);
    }
  }

  if (students.length === 0 || sortedDisciplines.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center h-full text-center">
        <AlertCircle className="w-12 h-12 text-yellow-500 mb-4" />
        <p className="text-gray-600 font-medium">
          {students.length === 0
            ? 'Aucun élève inscrit. Ajoutez des élèves dans la section Élèves.'
            : 'Aucune discipline. Ajoutez des disciplines dans la section Disciplines.'}
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-4 max-w-7xl mx-auto">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="p-2.5 rounded-xl bg-gradient-to-br from-red-500 to-red-700 text-white shadow-md">
            <PencilLine className="w-5 h-5" />
          </div>
          <div>
            <h3 className="text-lg font-bold text-gray-800">Saisie des notes - Trimestre {trimester}</h3>
            <p className="text-sm text-gray-500">{students.length} élèves - {sortedDisciplines.length} disciplines</p>
          </div>
        </div>
        <div className="flex items-center gap-3">
          <button
            onClick={handleDownloadPDF}
            disabled={!est || downloading || students.length === 0 || sortedDisciplines.length === 0}
            className="flex items-center gap-2 px-4 py-2.5 rounded-lg bg-gray-700 text-white font-semibold hover:bg-gray-800 disabled:opacity-50 transition-all shadow-md"
          >
            {downloading ? (
              <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-white" />
            ) : (
              <Download className="w-5 h-5" />
            )}
            PDF
          </button>
          <button
            onClick={() => { setNoteMap({}); setHasChanges(true); }}
            disabled={students.length === 0 || sortedDisciplines.length === 0}
            className="flex items-center gap-2 px-4 py-2.5 rounded-lg bg-gray-200 text-gray-700 font-semibold hover:bg-gray-300 disabled:opacity-50 transition-all shadow-md"
          >
            <Eraser className="w-5 h-5" />
            Mettre à zéro
          </button>
          <button
            onClick={saveAll}
            disabled={saving || !hasChanges}
            className={`flex items-center gap-2 px-6 py-2.5 rounded-lg font-semibold transition-all shadow-md ${
              saved
                ? 'bg-green-600 text-white'
                : hasChanges
                  ? 'bg-red-700 text-white hover:bg-red-800'
                  : 'bg-gray-200 text-gray-400 cursor-not-allowed'
            }`}
          >
            {saving ? (
              <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-white" />
            ) : saved ? (
              <>
                <Check className="w-5 h-5" />
                Enregistré !
              </>
            ) : (
              <>
                <Save className="w-5 h-5" />
                Enregistrer
              </>
            )}
          </button>
        </div>
      </div>

      {/* Grade table */}
      <div className="bg-white rounded-2xl shadow-sm border border-gray-200 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr className="bg-gray-50 border-b border-gray-200">
                <th className="text-left px-4 py-3 text-xs font-semibold text-gray-500 uppercase tracking-wider sticky left-0 bg-gray-50 z-10 min-w-[180px]">
                  Élève
                </th>
                {sortedDisciplines.map((disc) => (
                  <th key={disc.id} className="px-3 py-3 text-center min-w-[90px]">
                    <div className="text-xs font-semibold text-gray-700">{disc.name}</div>
                    <div className="text-xs text-gray-400 mt-0.5">Coef. {disc.coefficient}</div>
                  </th>
                ))}
                <th className="px-4 py-3 text-center min-w-[90px]">
                  <div className="text-xs font-semibold text-red-700 uppercase">Moyenne</div>
                  <div className="text-xs text-gray-400 mt-0.5">Rang</div>
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {students.map((student, sIdx) => {
                const result = results.find((r) => r.student.id === student.id);
                return (
                  <tr key={student.id} className="hover:bg-gray-50 transition-colors">
                    <td className="px-4 py-2.5 sticky left-0 bg-white group-hover:bg-gray-50 z-10 border-r border-gray-100">
                      <div className="flex items-center gap-2">
                        <span className="w-6 h-6 inline-flex items-center justify-center rounded-full bg-gray-100 text-gray-500 text-xs font-bold">
                          {sIdx + 1}
                        </span>
                        <div>
                          <div className="font-medium text-gray-800 text-sm">{student.last_name}</div>
                          <div className="text-xs text-gray-500">{student.first_name} {student.sex && <span className={student.sex === 'M' ? 'text-blue-600' : 'text-pink-600'}>{student.sex === 'M' ? '(M)' : '(F)'}</span>}</div>
                        </div>
                      </div>
                    </td>
                    {sortedDisciplines.map((disc) => {
                      const key = `${student.id}_${disc.id}`;
                      const value = noteMap[key] || '';
                      return (
                        <td key={disc.id} className="px-2 py-2.5 text-center">
                          <input
                            type="text"
                            inputMode="decimal"
                            value={value}
                            onChange={(e) => handleNoteChange(student.id, disc.id, e.target.value)}
                            placeholder="-"
                            className={`w-16 px-2 py-1.5 rounded-md border text-center text-sm outline-none transition-all ${
                              value && (parseFloat(value.replace(',', '.')) < 5)
                                ? 'border-red-200 bg-red-50 text-red-700 focus:border-red-400 focus:ring-1 focus:ring-red-200'
                                : value && (parseFloat(value.replace(',', '.')) >= 5)
                                  ? 'border-green-200 bg-green-50 text-green-700 focus:border-green-400 focus:ring-1 focus:ring-green-200'
                                  : 'border-gray-200 focus:border-red-400 focus:ring-1 focus:ring-red-200'
                            }`}
                          />
                        </td>
                      );
                    })}
                    <td className="px-4 py-2.5 text-center">
                      <div className={`text-sm font-bold ${result && result.average !== null && result.average >= 5 ? 'text-green-700' : result && result.average !== null ? 'text-red-600' : 'text-gray-400'}`}>
                        {formatNote(result?.average ?? null)}
                      </div>
                      <div className="text-xs text-gray-500 mt-0.5">
                        {result?.rank ? (result.rank === 1 ? '1er' : `${result.rank}e`) : '-'}
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      <p className="text-xs text-gray-400 text-center">
        Notes sur 10. Les cellules vertes indiquent les notes {'>'}= 5, les rouges {'<'} 5. Cliquez sur Enregistrer pour sauvegarder.
      </p>
    </div>
  );
}

import { useState } from 'react';
import { useData } from '@/context/DataContext';
import { db, uid } from '@/lib/db';
import { Save, Upload, Download, Database, AlertTriangle, Check, RotateCcw, FolderOpen } from 'lucide-react';

export default function BackupRestore() {
  const { establishment, disciplines, students, grades, attendances, refresh } = useData();
  const [importing, setImporting] = useState(false);
  const [resetting, setResetting] = useState(false);
  const [confirmReset, setConfirmReset] = useState(false);
  const [message, setMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  async function exportBackup() {
    const backup = {
      version: 3,
      exported_at: new Date().toISOString(),
      establishment,
      disciplines,
      students,
      grades,
      attendances,
    };
    const blob = new Blob([JSON.stringify(backup, null, 2)], { type: 'application/json' });

    if ('showSaveFilePicker' in window) {
      try {
        const handle = await (window as unknown as { showSaveFilePicker: (opts: unknown) => Promise<FileSystemFileHandle> }).showSaveFilePicker({
          suggestedName: `solle_backup_${new Date().toISOString().split('T')[0]}.json`,
          types: [{ description: 'Fichier JSON', accept: { 'application/json': ['.json'] } }],
        });
        const writable = await handle.createWritable();
        await writable.write(blob);
        await writable.close();
        setMessage({ type: 'success', text: 'Sauvegarde enregistrée sur le disque.' });
        return;
      } catch {
        // User cancelled or not supported, fall back to download
      }
    }

    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `solle_backup_${new Date().toISOString().split('T')[0]}.json`;
    a.click();
    URL.revokeObjectURL(url);
  }

  async function importBackup(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    await doImport(file);
    e.target.value = '';
  }

  async function doImport(file: File) {
    setImporting(true);
    setMessage(null);
    try {
      const text = await file.text();
      const data = JSON.parse(text);

      if (!Array.isArray(data.disciplines) || !Array.isArray(data.students)) {
        throw new Error('Fichier de sauvegarde invalide');
      }

      const summary = { disciplines: 0, students: 0, grades: 0, gradesSkipped: 0, attendances: 0, attendancesSkipped: 0 };

      await db.transaction('rw', db.establishment, db.disciplines, db.students, db.grades, db.attendances, async () => {
        await db.attendances.clear();
        await db.grades.clear();
        await db.students.clear();
        await db.disciplines.clear();
        await db.establishment.clear();

        if (data.establishment) {
          await db.establishment.add({ ...data.establishment, id: data.establishment.id || uid() });
        }

        // Disciplines, élèves, notes et présences sont restaurés indépendamment :
        // une sauvegarde sans discipline restaure quand même les élèves.
        const discMap = new Map<string, string>();
        const newDisciplines = data.disciplines.map((d: { id?: string; name: string; coefficient: number; display_order: number }) => {
          const newId = uid();
          if (d.id) discMap.set(d.id, newId);
          return { id: newId, name: d.name, coefficient: d.coefficient, display_order: d.display_order };
        });
        if (newDisciplines.length > 0) await db.disciplines.bulkAdd(newDisciplines);
        summary.disciplines = newDisciplines.length;

        const stuMap = new Map<string, string>();
        const newStudents = data.students.map((s: {
          id?: string; first_name: string; last_name: string; matricule: string | null;
          sex: string | null; birth_date: string | null; order_number: number | null; observation: string | null;
          birth_place?: string | null; photo_url?: string | null;
        }) => {
          const newId = uid();
          if (s.id) stuMap.set(s.id, newId);
          return {
            id: newId,
            first_name: s.first_name,
            last_name: s.last_name,
            matricule: s.matricule,
            sex: s.sex,
            birth_date: s.birth_date,
            order_number: s.order_number,
            observation: s.observation,
            birth_place: s.birth_place ?? null,
            photo_url: s.photo_url ?? null,
          };
        });
        if (newStudents.length > 0) await db.students.bulkAdd(newStudents);
        summary.students = newStudents.length;

        const rawGrades: Array<{ student_id: string; discipline_id: string; trimester: number; note: number }> =
          Array.isArray(data.grades) ? data.grades : [];
        const newGrades = rawGrades.flatMap((g) => {
          const newStuId = stuMap.get(g.student_id);
          const newDiscId = discMap.get(g.discipline_id);
          if (!newStuId || !newDiscId) return [];
          return [{ id: uid(), student_id: newStuId, discipline_id: newDiscId, trimester: g.trimester, note: g.note }];
        });
        if (newGrades.length > 0) await db.grades.bulkAdd(newGrades);
        summary.grades = newGrades.length;
        summary.gradesSkipped = rawGrades.length - newGrades.length;

        const rawAttendances: Array<{ student_id: string; date: string; period: 'morning' | 'afternoon'; status: 'present' | 'absent' | 'late'; justified?: boolean; reason?: string | null }> =
          Array.isArray(data.attendances) ? data.attendances : [];
        const newAttendances = rawAttendances.flatMap((a) => {
          const newStuId = stuMap.get(a.student_id);
          if (!newStuId) return [];
          return [{ id: uid(), student_id: newStuId, date: a.date, period: a.period, status: a.status, justified: !!a.justified, reason: a.reason ?? null }];
        });
        if (newAttendances.length > 0) await db.attendances.bulkAdd(newAttendances);
        summary.attendances = newAttendances.length;
        summary.attendancesSkipped = rawAttendances.length - newAttendances.length;
      });

      await refresh();
      const skipped = summary.gradesSkipped + summary.attendancesSkipped;
      setMessage({
        type: 'success',
        text:
          `Sauvegarde restaurée : ${summary.students} élèves, ${summary.disciplines} disciplines, ${summary.grades} notes, ${summary.attendances} présences.` +
          (skipped > 0 ? ` Attention : ${skipped} ligne(s) ignorée(s) (élève ou discipline introuvable dans le fichier).` : ''),
      });
    } catch (err) {
      setMessage({ type: 'error', text: `Erreur: ${err instanceof Error ? err.message : 'Fichier invalide'}` });
    }
    setImporting(false);
  }

  async function openFile() {
    if (!('showOpenFilePicker' in window)) return;
    try {
      const [handle] = await (window as unknown as { showOpenFilePicker: (opts: unknown) => Promise<FileSystemFileHandle[]> }).showOpenFilePicker({
        types: [{ description: 'Fichier JSON', accept: { 'application/json': ['.json'] } }],
      });
      const file = await handle.getFile();
      await doImport(file);
    } catch {
      // User cancelled
    }
  }

  async function resetAllData() {
    setResetting(true);
    try {
      await db.transaction('rw', db.establishment, db.disciplines, db.students, db.grades, db.attendances, async () => {
        await db.attendances.clear();
        await db.grades.clear();
        await db.students.clear();
        await db.disciplines.clear();
        await db.establishment.clear();
      });
      await refresh();
      setMessage({ type: 'success', text: 'Toutes les données ont été réinitialisées.' });
    } catch {
      setMessage({ type: 'error', text: 'Erreur lors de la réinitialisation.' });
    }
    setResetting(false);
    setConfirmReset(false);
  }

  const hasFSA = 'showOpenFilePicker' in window;

  return (
    <div className="max-w-3xl mx-auto space-y-4 sm:space-y-6">
      <div className="bg-gradient-to-r from-red-700 via-red-800 to-red-900 rounded-2xl p-5 sm:p-6 shadow-xl">
        <div className="flex items-center gap-3">
          <Database className="w-7 h-7 sm:w-8 sm:h-8 text-yellow-400 flex-shrink-0" />
          <div>
            <h2 className="text-xl sm:text-2xl font-black text-white">Sauvegarde & Restauration</h2>
            <p className="text-red-200 text-sm">Exportez, importez et réinitialisez vos données - 100% hors-ligne</p>
          </div>
        </div>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        {[
          { label: 'Élèves', value: students.length, color: 'text-red-700' },
          { label: 'Disciplines', value: disciplines.length, color: 'text-yellow-600' },
          { label: 'Notes', value: grades.length, color: 'text-green-700' },
          { label: 'Trimestres actifs', value: [1, 2, 3].filter((t) => grades.some((g) => g.trimester === t)).length, color: 'text-red-600' },
        ].map((stat) => (
          <div key={stat.label} className="bg-white rounded-xl border border-gray-200 p-3 sm:p-4 text-center">
            <p className={`text-2xl sm:text-3xl font-black ${stat.color}`}>{stat.value}</p>
            <p className="text-xs text-gray-500 mt-1">{stat.label}</p>
          </div>
        ))}
      </div>

      {/* Message */}
      {message && (
        <div className={`flex items-center gap-2 p-3 sm:p-4 rounded-xl ${
          message.type === 'success' ? 'bg-green-50 text-green-700 border border-green-200' : 'bg-red-50 text-red-700 border border-red-200'
        }`}>
          {message.type === 'success' ? <Check className="w-5 h-5 flex-shrink-0" /> : <AlertTriangle className="w-5 h-5 flex-shrink-0" />}
          <span className="font-medium text-sm sm:text-base">{message.text}</span>
        </div>
      )}

      {/* Export */}
      <div className="bg-white rounded-2xl shadow-sm border border-gray-200 p-5 sm:p-6">
        <div className="flex flex-col sm:flex-row sm:items-start gap-4">
          <div className="p-3 rounded-xl bg-green-100 text-green-700 flex-shrink-0 self-start">
            <Download className="w-6 h-6" />
          </div>
          <div className="flex-1">
            <h3 className="font-bold text-gray-800">Exporter les données</h3>
            <p className="text-sm text-gray-500 mt-1">
              Enregistrez un fichier de sauvegarde sur votre ordinateur. Contient l'établissement, les disciplines, les élèves et toutes les notes.
            </p>
            <button
              onClick={exportBackup}
              className="mt-4 flex items-center gap-2 px-5 py-2.5 rounded-lg bg-green-600 text-white font-semibold hover:bg-green-700 transition-colors shadow-sm"
            >
              <Download className="w-5 h-5" />
              {hasFSA ? 'Enregistrer sur le disque' : 'Télécharger la sauvegarde'}
            </button>
          </div>
        </div>
      </div>

      {/* Import */}
      <div className="bg-white rounded-2xl shadow-sm border border-gray-200 p-5 sm:p-6">
        <div className="flex flex-col sm:flex-row sm:items-start gap-4">
          <div className="p-3 rounded-xl bg-red-100 text-red-700 flex-shrink-0 self-start">
            <Upload className="w-6 h-6" />
          </div>
          <div className="flex-1">
            <h3 className="font-bold text-gray-800">Restaurer les données</h3>
            <p className="text-sm text-gray-500 mt-1">
              Importez un fichier de sauvegarde. Attention: toutes les données actuelles seront remplacées.
            </p>
            <div className="mt-4 flex flex-col sm:flex-row gap-2">
              {hasFSA && (
                <button
                  onClick={openFile}
                  disabled={importing}
                  className="flex items-center justify-center gap-2 px-5 py-2.5 rounded-lg bg-red-700 text-white font-semibold hover:bg-red-800 disabled:opacity-50 transition-colors shadow-sm"
                >
                  {importing ? <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-white" /> : <FolderOpen className="w-5 h-5" />}
                  Ouvrir un fichier
                </button>
              )}
              <label className="cursor-pointer inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-lg bg-gray-700 text-white font-semibold hover:bg-gray-800 transition-colors shadow-sm">
                {importing ? (
                  <>
                    <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-white" />
                    Restauration...
                  </>
                ) : (
                  <>
                    <Upload className="w-5 h-5" />
                    Choisir un fichier
                  </>
                )}
                <input type="file" accept=".json" onChange={importBackup} className="hidden" disabled={importing} />
              </label>
            </div>
          </div>
        </div>
        <div className="mt-4 flex items-start gap-2 p-3 rounded-lg bg-yellow-50 border border-yellow-200 text-yellow-700 text-sm">
          <AlertTriangle className="w-4 h-4 mt-0.5 flex-shrink-0" />
          <p>La restauration remplace toutes les données existantes. Cette action est irréversible.</p>
        </div>
      </div>

      {/* Reset */}
      <div className="bg-white rounded-2xl shadow-sm border border-gray-200 p-5 sm:p-6">
        <div className="flex flex-col sm:flex-row sm:items-start gap-4">
          <div className="p-3 rounded-xl bg-orange-100 text-orange-700 flex-shrink-0 self-start">
            <RotateCcw className="w-6 h-6" />
          </div>
          <div className="flex-1">
            <h3 className="font-bold text-gray-800">Réinitialiser les données</h3>
            <p className="text-sm text-gray-500 mt-1">
              Supprime définitivement toutes les données: élèves, notes, disciplines et établissement.
            </p>
            {!confirmReset ? (
              <button
                onClick={() => setConfirmReset(true)}
                className="mt-4 flex items-center gap-2 px-5 py-2.5 rounded-lg bg-orange-600 text-white font-semibold hover:bg-orange-700 transition-colors shadow-sm"
              >
                <RotateCcw className="w-5 h-5" />
                Mettre à zéro
              </button>
            ) : (
              <div className="mt-4 p-4 rounded-xl bg-red-50 border border-red-200">
                <p className="text-sm font-medium text-red-700 mb-3">
                  Confirmer la suppression de toutes les données ? Cette action est irréversible.
                </p>
                <div className="flex flex-col sm:flex-row gap-2">
                  <button
                    onClick={resetAllData}
                    disabled={resetting}
                    className="flex items-center justify-center gap-2 px-5 py-2.5 rounded-lg bg-red-700 text-white font-semibold hover:bg-red-800 disabled:opacity-50 transition-colors"
                  >
                    {resetting ? <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-white" /> : <RotateCcw className="w-5 h-5" />}
                    Oui, tout supprimer
                  </button>
                  <button
                    onClick={() => setConfirmReset(false)}
                    className="px-5 py-2.5 rounded-lg text-gray-600 hover:bg-gray-200 font-medium"
                  >
                    Annuler
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

import { useState, useEffect, useMemo } from 'react';
import { useData } from '@/context/DataContext';
import { db, uid, type Attendance, type AttendancePeriod, type AttendanceStatus } from '@/lib/db';
import { STATUS_LABELS, NEXT_STATUS, todayISO } from '@/lib/attendance';
import { CalendarCheck, Check, X, Clock, Save, Users, AlertCircle } from 'lucide-react';

interface DraftRow {
  status: AttendanceStatus;
  justified: boolean;
  reason: string;
}

export default function AttendanceDaily() {
  const { students, attendances, refreshAttendances } = useData();
  const [date, setDate] = useState(todayISO());
  const [period, setPeriod] = useState<AttendancePeriod>('morning');
  const [draft, setDraft] = useState<Record<string, DraftRow>>({});
  const [saving, setSaving] = useState(false);
  const [savedMsg, setSavedMsg] = useState(false);

  const sortedStudents = useMemo(
    () => [...students].sort((a, b) => a.last_name.localeCompare(b.last_name, 'fr') || a.first_name.localeCompare(b.first_name, 'fr')),
    [students],
  );

  // Load existing attendances for this date+period into draft
  useEffect(() => {
    const existing: Record<string, DraftRow> = {};
    attendances
      .filter((a) => a.date === date && a.period === period)
      .forEach((a) => {
        existing[a.student_id] = {
          status: a.status,
          justified: a.justified,
          reason: a.reason || '',
        };
      });

    // Default everyone to "present"
    sortedStudents.forEach((s) => {
      if (!existing[s.id]) {
        existing[s.id] = { status: 'present', justified: false, reason: '' };
      }
    });
    setDraft(existing);
  }, [date, period, attendances, sortedStudents]);

  function cycleStatus(studentId: string) {
    setDraft((prev) => {
      const cur = prev[studentId] || { status: 'present' as AttendanceStatus, justified: false, reason: '' };
      return { ...prev, [studentId]: { ...cur, status: NEXT_STATUS[cur.status] } };
    });
  }

  function toggleJustified(studentId: string) {
    setDraft((prev) => {
      const cur = prev[studentId] || { status: 'present' as AttendanceStatus, justified: false, reason: '' };
      return { ...prev, [studentId]: { ...cur, justified: !cur.justified } };
    });
  }

  function setReason(studentId: string, reason: string) {
    setDraft((prev) => {
      const cur = prev[studentId] || { status: 'present' as AttendanceStatus, justified: false, reason: '' };
      return { ...prev, [studentId]: { ...cur, reason } };
    });
  }

  async function handleSave() {
    setSaving(true);
    try {
      const existing = attendances.filter((a) => a.date === date && a.period === period);
      const existingIds = new Set(existing.map((a) => a.student_id));

      const newRecords: Attendance[] = [];
      const updates: Attendance[] = [];

      sortedStudents.forEach((s) => {
        const d = draft[s.id];
        if (!d) return;
        if (existingIds.has(s.id)) {
          const ex = existing.find((a) => a.student_id === s.id);
          if (ex) {
            updates.push({
              ...ex,
              status: d.status,
              justified: d.justified,
              reason: d.reason || null,
            });
          }
        } else {
          newRecords.push({
            id: uid(),
            student_id: s.id,
            date,
            period,
            status: d.status,
            justified: d.justified,
            reason: d.reason || null,
          });
        }
      });

      if (updates.length > 0) {
        await db.attendances.bulkPut(updates);
      }
      if (newRecords.length > 0) {
        await db.attendances.bulkAdd(newRecords);
      }

      await refreshAttendances();
      setSavedMsg(true);
      setTimeout(() => setSavedMsg(false), 2500);
    } finally {
      setSaving(false);
    }
  }

  const statusColor = (s: AttendanceStatus) => {
    if (s === 'present') return 'bg-green-100 text-green-700 border-green-300';
    if (s === 'absent') return 'bg-red-100 text-red-700 border-red-300';
    return 'bg-yellow-100 text-yellow-700 border-yellow-300';
  };

  const statusIcon = (s: AttendanceStatus) => {
    if (s === 'present') return <Check className="w-3.5 h-3.5" />;
    if (s === 'absent') return <X className="w-3.5 h-3.5" />;
    return <Clock className="w-3.5 h-3.5" />;
  };

  return (
    <div className="space-y-4 max-w-4xl mx-auto">
      <div className="flex items-center gap-3">
        <div className="p-2.5 rounded-xl bg-gradient-to-br from-blue-500 to-blue-700 text-white shadow-md">
          <CalendarCheck className="w-5 h-5" />
        </div>
        <div>
          <h3 className="text-lg font-bold text-gray-800">Appel du jour</h3>
          <p className="text-sm text-gray-500">Saisie des présences, absences et retards</p>
        </div>
      </div>

      {students.length === 0 && (
        <div className="flex items-center gap-2 p-3 rounded-lg bg-yellow-50 text-yellow-700 text-sm border border-yellow-200">
          <AlertCircle className="w-4 h-4 flex-shrink-0" />
          <span>Ajoutez d'abord des élèves (page Élèves) pour faire l'appel.</span>
        </div>
      )}

      {/* Controls */}
      <div className="bg-white rounded-xl border border-gray-200 p-4 shadow-sm flex flex-col sm:flex-row gap-3 sm:items-end">
        <div className="flex-1">
          <label className="block text-xs font-medium text-gray-500 mb-1">Date</label>
          <input
            type="date"
            value={date}
            onChange={(e) => setDate(e.target.value)}
            className="w-full px-3 py-2 rounded-lg border border-gray-300 focus:border-red-500 focus:ring-2 focus:ring-red-200 outline-none text-sm"
          />
        </div>
        <div className="flex-1">
          <label className="block text-xs font-medium text-gray-500 mb-1">Période</label>
          <div className="flex gap-2">
            <button
              onClick={() => setPeriod('morning')}
              className={`flex-1 py-2 rounded-lg text-sm font-medium border transition-colors ${
                period === 'morning'
                  ? 'bg-red-700 text-white border-red-700'
                  : 'bg-white text-gray-600 border-gray-300 hover:border-red-300'
              }`}
            >
              Matin
            </button>
            <button
              onClick={() => setPeriod('afternoon')}
              className={`flex-1 py-2 rounded-lg text-sm font-medium border transition-colors ${
                period === 'afternoon'
                  ? 'bg-red-700 text-white border-red-700'
                  : 'bg-white text-gray-600 border-gray-300 hover:border-red-300'
              }`}
            >
              Après-midi
            </button>
          </div>
        </div>
      </div>

      {/* Student list */}
      {sortedStudents.length > 0 && (
        <div className="space-y-2">
          <div className="flex items-center gap-2 text-xs text-gray-500 px-1">
            <Users className="w-4 h-4" />
            Touchez le bouton de statut pour basculer : Présent → Absent → Retard
          </div>

          {sortedStudents.map((s) => {
            const d = draft[s.id] || { status: 'present' as AttendanceStatus, justified: false, reason: '' };
            return (
              <div
                key={s.id}
                className="bg-white rounded-xl border border-gray-200 p-3 shadow-sm"
              >
                <div className="flex items-center gap-3">
                  <div className="flex-1 min-w-0">
                    <p className="font-semibold text-gray-800 text-sm truncate">
                      {s.last_name} {s.first_name}
                      {s.sex && <span className="text-xs ml-1 text-gray-400">({s.sex})</span>}
                    </p>
                    {s.matricule && <p className="text-xs text-gray-400">Matr: {s.matricule}</p>}
                  </div>

                  <button
                    onClick={() => cycleStatus(s.id)}
                    className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold border transition-all active:scale-95 ${statusColor(d.status)}`}
                  >
                    {statusIcon(d.status)}
                    {STATUS_LABELS[d.status]}
                  </button>
                </div>

                {d.status !== 'present' && (
                  <div className="flex flex-col sm:flex-row gap-2 mt-2 pt-2 border-t border-gray-100">
                    <label className="flex items-center gap-1.5 text-xs text-gray-600 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={d.justified}
                        onChange={() => toggleJustified(s.id)}
                        className="w-4 h-4 rounded border-gray-300 text-red-700 focus:ring-red-500"
                      />
                      Justifié
                    </label>
                    <input
                      type="text"
                      value={d.reason}
                      onChange={(e) => setReason(s.id, e.target.value)}
                      placeholder="Motif (facultatif)"
                      className="flex-1 px-3 py-1.5 rounded-lg border border-gray-200 text-xs focus:border-red-400 focus:ring-1 focus:ring-red-200 outline-none"
                    />
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      {/* Save */}
      {sortedStudents.length > 0 && (
        <div className="sticky bottom-4 flex items-center gap-3">
          <button
            onClick={handleSave}
            disabled={saving}
            className="flex-1 flex items-center justify-center gap-2 py-3 rounded-xl bg-red-700 text-white font-semibold hover:bg-red-800 disabled:opacity-50 transition-colors shadow-lg"
          >
            {saving ? (
              <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-white" />
            ) : (
              <>
                <Save className="w-5 h-5" />
                Enregistrer l'appel
              </>
            )}
          </button>
          {savedMsg && (
            <span className="px-3 py-2 rounded-lg bg-green-100 text-green-700 text-sm font-medium animate-pulse">
              Enregistré !
            </span>
          )}
        </div>
      )}
    </div>
  );
}

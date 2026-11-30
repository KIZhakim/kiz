import { useState, useMemo } from 'react';
import { useData } from '@/context/DataContext';
import { computeAttendanceTotals, getTrimesterRange } from '@/lib/attendance';
import { BarChart3, Calendar, AlertTriangle, FileText } from 'lucide-react';

export default function AttendanceSummary() {
  const { students, attendances } = useData();
  const [trimester, setTrimester] = useState<number | 0>(0); // 0 = whole year

  const sortedStudents = useMemo(
    () => [...students].sort((a, b) => a.last_name.localeCompare(b.last_name, 'fr') || a.first_name.localeCompare(b.first_name, 'fr')),
    [students],
  );

  const rows = sortedStudents.map((s) => ({
    student: s,
    totals: computeAttendanceTotals(attendances, s.id, trimester === 0 ? null : trimester),
  }));

  const alertThreshold = 5;
  const aboveThreshold = rows.filter((r) => r.totals.unjustifiedAbsences > alertThreshold);
  const range = trimester === 0 ? null : getTrimesterRange(trimester);

  return (
    <div className="space-y-4 max-w-5xl mx-auto">
      <div className="flex items-center gap-3">
        <div className="p-2.5 rounded-xl bg-gradient-to-br from-purple-500 to-purple-700 text-white shadow-md">
          <BarChart3 className="w-5 h-5" />
        </div>
        <div>
          <h3 className="text-lg font-bold text-gray-800">Bilan des absences</h3>
          <p className="text-sm text-gray-500">Récapitulatif par élève</p>
        </div>
      </div>

      {/* Period selector */}
      <div className="bg-white rounded-xl border border-gray-200 p-4 shadow-sm">
        <div className="flex items-center gap-2 mb-2 text-xs text-gray-500">
          <Calendar className="w-4 h-4" />
          Période
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            onClick={() => setTrimester(0)}
            className={`px-4 py-2 rounded-lg text-sm font-medium border transition-colors ${
              trimester === 0
                ? 'bg-red-700 text-white border-red-700'
                : 'bg-white text-gray-600 border-gray-300 hover:border-red-300'
            }`}
          >
            Année complète
          </button>
          {[1, 2, 3].map((t) => (
            <button
              key={t}
              onClick={() => setTrimester(t)}
              className={`px-4 py-2 rounded-lg text-sm font-medium border transition-colors ${
                trimester === t
                  ? 'bg-red-700 text-white border-red-700'
                  : 'bg-white text-gray-600 border-gray-300 hover:border-red-300'
              }`}
            >
              Trimestre {t}
            </button>
          ))}
        </div>
        {range && (
          <p className="text-xs text-gray-400 mt-2">
            Du {range.start} au {range.end}
          </p>
        )}
      </div>

      {/* Alert banner */}
      {aboveThreshold.length > 0 && (
        <div className="flex items-start gap-3 p-4 rounded-xl bg-red-50 border border-red-200">
          <AlertTriangle className="w-5 h-5 text-red-600 flex-shrink-0 mt-0.5" />
          <div>
            <p className="font-semibold text-red-800 text-sm">
              {aboveThreshold.length} élève(s) au-dessus de {alertThreshold} absences non justifiées
            </p>
            <p className="text-xs text-red-600 mt-0.5">
              {aboveThreshold.map((r) => `${r.student.last_name} ${r.student.first_name}`).join(', ')}
            </p>
          </div>
        </div>
      )}

      {/* Table */}
      {rows.length === 0 ? (
        <div className="text-center py-12 text-gray-400">
          <FileText className="w-12 h-12 mx-auto mb-3 opacity-30" />
          <p>Aucun élève enregistré.</p>
        </div>
      ) : (
        <div className="bg-white rounded-xl border border-gray-200 shadow-sm overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="bg-gray-50 border-b border-gray-200">
                  <th className="text-left px-4 py-3 font-semibold text-gray-700">Élève</th>
                  <th className="text-center px-4 py-3 font-semibold text-green-700">Abs. justifiées</th>
                  <th className="text-center px-4 py-3 font-semibold text-red-700">Abs. non justifiées</th>
                  <th className="text-center px-4 py-3 font-semibold text-gray-900">Total absences</th>
                  <th className="text-center px-4 py-3 font-semibold text-yellow-700">Retards</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((r) => {
                  const alert = r.totals.unjustifiedAbsences > alertThreshold;
                  return (
                    <tr key={r.student.id} className="border-b border-gray-100 last:border-0 hover:bg-gray-50">
                      <td className="px-4 py-3">
                        <p className="font-medium text-gray-800">
                          {r.student.last_name} {r.student.first_name}
                        </p>
                        {r.student.matricule && (
                          <p className="text-xs text-gray-400">Matr: {r.student.matricule}</p>
                        )}
                      </td>
                      <td className="text-center px-4 py-3 font-semibold text-green-700">{r.totals.justifiedAbsences}</td>
                      <td className={`text-center px-4 py-3 font-semibold ${alert ? 'text-red-700' : 'text-red-600'}`}>
                        {r.totals.unjustifiedAbsences}
                        {alert && <span className="block text-xs text-red-500">⚠ seuil dépassé</span>}
                      </td>
                      <td className="text-center px-4 py-3 font-semibold text-gray-900">{r.totals.totalAbsences}</td>
                      <td className="text-center px-4 py-3 text-yellow-700 font-semibold">{r.totals.late}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}

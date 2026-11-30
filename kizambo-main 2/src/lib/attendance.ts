import type { Attendance, AttendanceStatus } from './db';

export interface AttendanceTotals {
  totalAbsences: number;
  justifiedAbsences: number;
  unjustifiedAbsences: number;
  late: number;
}

export interface TrimesterDateRange {
  start: string;
  end: string;
}

export function getSchoolYearStart(): number {
  const now = new Date();
  return now.getMonth() >= 8 ? now.getFullYear() : now.getFullYear() - 1;
}

export function getTrimesterRange(trimester: number): TrimesterDateRange {
  const sy = getSchoolYearStart();
  const next = sy + 1;
  switch (trimester) {
    case 1:
      return { start: `${sy}-09-01`, end: `${sy}-12-31` };
    case 2:
      return { start: `${next}-01-01`, end: `${next}-03-31` };
    case 3:
      return { start: `${next}-04-01`, end: `${next}-07-31` };
    default:
      return { start: `${sy}-09-01`, end: `${sy}-12-31` };
  }
}

export function computeAttendanceTotals(
  attendances: Attendance[],
  studentId: string,
  trimester: number | null = null,
): AttendanceTotals {
  let filtered = attendances.filter((a) => a.student_id === studentId);

  if (trimester !== null) {
    const range = getTrimesterRange(trimester);
    filtered = filtered.filter((a) => a.date >= range.start && a.date <= range.end);
  }

  const absences = filtered.filter((a) => a.status === 'absent');
  const justifiedAbsences = absences.filter((a) => a.justified).length;
  const unjustifiedAbsences = absences.filter((a) => !a.justified).length;
  const late = filtered.filter((a) => a.status === 'late').length;

  return {
    totalAbsences: absences.length,
    justifiedAbsences,
    unjustifiedAbsences,
    late,
  };
}

export function formatTotalsLine(totals: AttendanceTotals): string {
  return `Abs: ${totals.totalAbsences} (J: ${totals.justifiedAbsences}, NJ: ${totals.unjustifiedAbsences}) — Retards: ${totals.late}`;
}

export const STATUS_LABELS: Record<AttendanceStatus, string> = {
  present: 'Présent',
  absent: 'Absent',
  late: 'Retard',
};

export const NEXT_STATUS: Record<AttendanceStatus, AttendanceStatus> = {
  present: 'absent',
  absent: 'late',
  late: 'present',
};

export function todayISO(): string {
  const d = new Date();
  const tz = d.getTimezoneOffset() * 60000;
  return new Date(d.getTime() - tz).toISOString().slice(0, 10);
}

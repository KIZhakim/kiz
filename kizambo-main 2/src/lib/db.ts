import Dexie, { type Table } from 'dexie';

export interface Establishment {
  id: string;
  name: string;
  logo_url: string | null;
  address: string | null;
  phone: string | null;
  school_year: string;
  class_name: string | null;
  teacher_name: string | null;
  director_name: string | null;
  motto: string | null;
}

export interface Discipline {
  id: string;
  name: string;
  coefficient: number;
  display_order: number;
}

export interface Student {
  id: string;
  first_name: string;
  last_name: string;
  matricule: string | null;
  sex: string | null;
  birth_date: string | null;
  order_number: number | null;
  birth_place: string | null;
  observation: string | null;
  photo_url: string | null;
}

export interface Grade {
  id: string;
  student_id: string;
  discipline_id: string;
  trimester: number;
  note: number;
}

export type AttendancePeriod = 'morning' | 'afternoon';
export type AttendanceStatus = 'present' | 'absent' | 'late';

export interface Attendance {
  id: string;
  student_id: string;
  date: string; // YYYY-MM-DD
  period: AttendancePeriod;
  status: AttendanceStatus;
  justified: boolean;
  reason: string | null;
}

class SolleDB extends Dexie {
  establishment!: Table<Establishment, string>;
  disciplines!: Table<Discipline, string>;
  students!: Table<Student, string>;
  grades!: Table<Grade, string>;
  attendances!: Table<Attendance, string>;

  constructor() {
    super('solle-db');
    this.version(1).stores({
      establishment: 'id',
      disciplines: 'id, display_order',
      students: 'id, last_name, first_name',
      grades: 'id, student_id, discipline_id, trimester',
      users: 'id, &email',
    });
    this.version(2).stores({
      establishment: 'id',
      disciplines: 'id, display_order',
      students: 'id, last_name, first_name',
      grades: 'id, student_id, discipline_id, trimester',
      users: null,
    });
    this.version(3).stores({
      establishment: 'id',
      disciplines: 'id, display_order',
      students: 'id, last_name, first_name',
      grades: 'id, student_id, discipline_id, trimester',
    });
    this.version(4).stores({
      establishment: 'id',
      disciplines: 'id, display_order',
      students: 'id, last_name, first_name',
      grades: 'id, student_id, discipline_id, trimester',
    });
    this.version(5).stores({
      establishment: 'id',
      disciplines: 'id, display_order',
      students: 'id, last_name, first_name',
      grades: 'id, student_id, discipline_id, trimester',
      attendances: 'id, student_id, date, period, [student_id+date]',
    });
  }
}

export const db = new SolleDB();

export function uid(): string {
  return crypto.randomUUID();
}

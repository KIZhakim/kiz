import { createContext, useContext, useState, useEffect, type ReactNode } from 'react';
import { db, type Establishment, type Discipline, type Student, type Grade, type Attendance } from '@/lib/db';

interface DataContextValue {
  establishment: Establishment | null;
  disciplines: Discipline[];
  students: Student[];
  grades: Grade[];
  attendances: Attendance[];
  loading: boolean;
  refresh: () => Promise<void>;
  refreshEstablishment: () => Promise<void>;
  refreshDisciplines: () => Promise<void>;
  refreshStudents: () => Promise<void>;
  refreshGrades: () => Promise<void>;
  refreshAttendances: () => Promise<void>;
}

const DataContext = createContext<DataContextValue | null>(null);

export function DataProvider({ children }: { children: ReactNode }) {
  const [establishment, setEstablishment] = useState<Establishment | null>(null);
  const [disciplines, setDisciplines] = useState<Discipline[]>([]);
  const [students, setStudents] = useState<Student[]>([]);
  const [grades, setGrades] = useState<Grade[]>([]);
  const [attendances, setAttendances] = useState<Attendance[]>([]);
  const [loading, setLoading] = useState(true);

  async function fetchAll() {
    setLoading(true);
    const [est, disc, stu, gr, att] = await Promise.all([
      db.establishment.toArray(),
      db.disciplines.orderBy('display_order').toArray(),
      db.students.orderBy('last_name').toArray(),
      db.grades.toArray(),
      db.attendances.toArray(),
    ]);
    setEstablishment(est[0] || null);
    setDisciplines(disc);
    setStudents(stu);
    setGrades(gr);
    setAttendances(att);
    setLoading(false);
  }

  useEffect(() => {
    fetchAll();
  }, []);

  return (
    <DataContext.Provider
      value={{
        establishment,
        disciplines,
        students,
        grades,
        attendances,
        loading,
        refresh: fetchAll,
        refreshEstablishment: async () => {
          const est = await db.establishment.toArray();
          setEstablishment(est[0] || null);
        },
        refreshDisciplines: async () => {
          const disc = await db.disciplines.orderBy('display_order').toArray();
          setDisciplines(disc);
        },
        refreshStudents: async () => {
          const stu = await db.students.orderBy('last_name').toArray();
          setStudents(stu);
        },
        refreshGrades: async () => {
          const gr = await db.grades.toArray();
          setGrades(gr);
        },
        refreshAttendances: async () => {
          const att = await db.attendances.toArray();
          setAttendances(att);
        },
      }}
    >
      {children}
    </DataContext.Provider>
  );
}

export function useData() {
  const ctx = useContext(DataContext);
  if (!ctx) throw new Error('useData must be used within DataProvider');
  return ctx;
}

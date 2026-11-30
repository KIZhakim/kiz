import { useData } from '@/context/DataContext';
import {
  Users,
  BookOpen,
  GraduationCap,
  Trophy,
  TrendingUp,
  FileText,
  Award,
  Building2,
  ArrowRight,
} from 'lucide-react';
import { computeTrimesterResults, computeAnnualResults, formatNote } from '@/lib/calculations';

interface Props {
  onNavigate: (page: string) => void;
}

export default function Dashboard({ onNavigate }: Props) {
  const { establishment, disciplines, students, grades, loading } = useData();

  if (loading) {
    return (
      <div className="flex items-center justify-center h-full">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-red-700" />
      </div>
    );
  }

  const t1Results = computeTrimesterResults(students, disciplines, grades, 1);
  const t2Results = computeTrimesterResults(students, disciplines, grades, 2);
  const t3Results = computeTrimesterResults(students, disciplines, grades, 3);
  const annualResults = computeAnnualResults(students, disciplines, grades);

  const t1Evaluated = t1Results.filter((r) => r.average !== null).length;
  const t2Evaluated = t2Results.filter((r) => r.average !== null).length;
  const t3Evaluated = t3Results.filter((r) => r.average !== null).length;

  const t1Passing = t1Results.filter((r) => r.average !== null && r.average >= 5).length;
  const t2Passing = t2Results.filter((r) => r.average !== null && r.average >= 5).length;
  const t3Passing = t3Results.filter((r) => r.average !== null && r.average >= 5).length;

  const t1Avg =
    t1Evaluated > 0
      ? t1Results.filter((r) => r.average !== null).reduce((a, b) => a + (b.average ?? 0), 0) / t1Evaluated
      : 0;

  const annualEvaluated = annualResults.filter((r) => r.annualAverage !== null).length;

  const stats = [
    {
      label: 'Élèves inscrits',
      value: students.length,
      icon: <Users className="w-6 h-6" />,
      color: 'from-red-500 to-red-600',
      page: 'students',
    },
    {
      label: 'Disciplines',
      value: disciplines.length,
      icon: <BookOpen className="w-6 h-6" />,
      color: 'from-yellow-400 to-yellow-600',
      page: 'disciplines',
    },
    {
      label: 'Notes saisies',
      value: grades.length,
      icon: <GraduationCap className="w-6 h-6" />,
      color: 'from-green-500 to-green-600',
      page: 'grades-t1',
    },
    {
      label: 'Élèves classés (annuel)',
      value: annualEvaluated,
      icon: <Award className="w-6 h-6" />,
      color: 'from-red-600 to-red-700',
      page: 'ranking-annual',
    },
  ];

  const trimesterCards = [
    { trimester: 1, evaluated: t1Evaluated, passing: t1Passing, avg: t1Avg, results: t1Results },
    { trimester: 2, evaluated: t2Evaluated, passing: t2Passing, avg: 0, results: t2Results },
    { trimester: 3, evaluated: t3Evaluated, passing: t3Passing, avg: 0, results: t3Results },
  ];

  trimesterCards[1].avg =
    t2Evaluated > 0
      ? t2Results.filter((r) => r.average !== null).reduce((a, b) => a + (b.average ?? 0), 0) / t2Evaluated
      : 0;
  trimesterCards[2].avg =
    t3Evaluated > 0
      ? t3Results.filter((r) => r.average !== null).reduce((a, b) => a + (b.average ?? 0), 0) / t3Evaluated
      : 0;

  return (
    <div className="space-y-6 max-w-7xl mx-auto">
      {/* Hero banner */}
      <div className="relative overflow-hidden rounded-2xl bg-gradient-to-r from-red-700 via-red-800 to-red-900 shadow-xl">
        <div className="absolute inset-0 opacity-10">
          <div className="absolute top-0 right-0 w-64 h-64 rounded-full bg-yellow-400 blur-3xl" />
          <div className="absolute bottom-0 left-0 w-48 h-48 rounded-full bg-green-500 blur-3xl" />
        </div>
        <div className="relative p-6 lg:p-8">
          <div className="flex items-center gap-3 mb-2">
            <Building2 className="w-8 h-8 text-yellow-400" />
            <h1 className="text-2xl lg:text-3xl font-black text-white">
              {establishment?.name || 'Mon Établissement'}
            </h1>
          </div>
          <p className="text-red-200 text-sm lg:text-base">
            {establishment?.school_year} {establishment?.class_name ? `- ${establishment.class_name}` : ''}
          </p>
          <p className="text-yellow-300 text-sm mt-2 italic">
            La patrie ou la mort, nous vaincrons !
          </p>
        </div>
      </div>

      {/* Stat cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {stats.map((stat) => (
          <button
            key={stat.label}
            onClick={() => onNavigate(stat.page)}
            className="group bg-white rounded-xl shadow-sm border border-gray-200 p-5 text-left hover:shadow-md transition-all hover:-translate-y-0.5"
          >
            <div className={`inline-flex p-3 rounded-xl bg-gradient-to-br ${stat.color} text-white shadow-md mb-3`}>
              {stat.icon}
            </div>
            <p className="text-3xl font-black text-gray-800">{stat.value}</p>
            <p className="text-sm text-gray-500 mt-1 flex items-center gap-1">
              {stat.label}
              <ArrowRight className="w-3 h-3 opacity-0 group-hover:opacity-100 transition-opacity" />
            </p>
          </button>
        ))}
      </div>

      {/* Trimester overview */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        {trimesterCards.map((t) => (
          <div
            key={t.trimester}
            className="bg-white rounded-xl shadow-sm border border-gray-200 p-5"
          >
            <div className="flex items-center justify-between mb-4">
              <h3 className="font-bold text-gray-800 flex items-center gap-2">
                <Trophy className="w-5 h-5 text-yellow-500" />
                Trimestre {t.trimester}
              </h3>
              <span className={`text-xs px-2 py-1 rounded-full font-medium ${
                t.evaluated > 0 ? 'bg-green-100 text-green-700' : 'bg-gray-100 text-gray-500'
              }`}>
                {t.evaluated > 0 ? 'En cours' : 'Vide'}
              </span>
            </div>
            <div className="space-y-3">
              <div className="flex items-center justify-between text-sm">
                <span className="text-gray-500">Élèves évalués</span>
                <span className="font-semibold text-gray-800">{t.evaluated}</span>
              </div>
              <div className="flex items-center justify-between text-sm">
                <span className="text-gray-500">Ont la moyenne</span>
                <span className="font-semibold text-green-600">{t.passing}</span>
              </div>
              <div className="flex items-center justify-between text-sm">
                <span className="text-gray-500">Moyenne classe</span>
                <span className="font-semibold text-red-700">{formatNote(t.avg)}</span>
              </div>
              <div className="pt-2 border-t border-gray-100">
                <button
                  onClick={() => onNavigate(`grades-t${t.trimester}`)}
                  className="text-sm text-red-700 font-medium hover:underline flex items-center gap-1"
                >
                  Saisir les notes <ArrowRight className="w-3 h-3" />
                </button>
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Quick actions */}
      <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-5">
        <h3 className="font-bold text-gray-800 mb-4 flex items-center gap-2">
          <FileText className="w-5 h-5 text-red-700" />
          Actions rapides
        </h3>
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
          {[
            { label: 'Bulletins T1', page: 'bulletins-t1', icon: <FileText className="w-5 h-5" /> },
            { label: 'Classement annuel', page: 'ranking-annual', icon: <Trophy className="w-5 h-5" /> },
            { label: 'Rapports PDF', page: 'pdf-reports', icon: <FileText className="w-5 h-5" /> },
            { label: 'Établissement', page: 'establishment', icon: <Building2 className="w-5 h-5" /> },
          ].map((action) => (
            <button
              key={action.label}
              onClick={() => onNavigate(action.page)}
              className="flex flex-col items-center gap-2 p-4 rounded-xl border border-gray-200 hover:border-red-300 hover:bg-red-50 transition-all group"
            >
              <span className="p-2 rounded-lg bg-gray-100 group-hover:bg-red-100 text-gray-600 group-hover:text-red-700 transition-colors">
                {action.icon}
              </span>
              <span className="text-sm font-medium text-gray-700">{action.label}</span>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}

import { lazy, Suspense, useState } from 'react';
import {
  LayoutDashboard,
  Building2,
  BookOpen,
  Users,
  GraduationCap,
  FileText,
  Trophy,
  BarChart3,
  Save,
  ChevronDown,
  ChevronRight,
  School,
  PencilLine,
  Award,
  IdCard as IdCardIcon,
  CalendarCheck,
  Shield,
} from 'lucide-react';
import { AuthProvider, useAuth } from '@/context/AuthContext';
import { DataProvider } from '@/context/DataContext';
import Login from '@/pages/Login';
import LicenseBanner from '@/components/LicenseBanner';
const Dashboard = lazy(() => import('@/pages/Dashboard'));
const Establishment = lazy(() => import('@/pages/Establishment'));
const Disciplines = lazy(() => import('@/pages/Disciplines'));
const Students = lazy(() => import('@/pages/Students'));
const GradeEntry = lazy(() => import('@/pages/GradeEntry'));
const Bulletins = lazy(() => import('@/pages/Bulletins'));
const AnnualBulletins = lazy(() => import('@/pages/AnnualBulletins'));
const DisciplineReport = lazy(() => import('@/pages/DisciplineReport'));
const Ranking = lazy(() => import('@/pages/Ranking'));
const PdfReports = lazy(() => import('@/pages/PdfReports'));
const BackupRestore = lazy(() => import('@/pages/BackupRestore'));
const IdCards = lazy(() => import('@/pages/IdCards'));
const AttendanceDaily = lazy(() => import('@/pages/AttendanceDaily'));
const AttendanceSummary = lazy(() => import('@/pages/AttendanceSummary'));
const Privacy = lazy(() => import('@/pages/Privacy'));

type PageId =
  | 'dashboard'
  | 'establishment'
  | 'disciplines'
  | 'students'
  | 'grades-t1'
  | 'grades-t2'
  | 'grades-t3'
  | 'bulletins-t1'
  | 'bulletins-t2'
  | 'bulletins-t3'
  | 'discipline-t1'
  | 'discipline-t2'
  | 'discipline-t3'
  | 'ranking-t1'
  | 'ranking-t2'
  | 'ranking-t3'
  | 'ranking-annual'
  | 'annual-bulletins'
  | 'pdf-reports'
  | 'id-cards'
  | 'backup'
  | 'attendance-daily'
  | 'attendance-summary'
  | 'privacy';

interface NavItem {
  id: PageId;
  label: string;
  icon: React.ReactNode;
}

interface NavSection {
  title: string;
  icon: React.ReactNode;
  items: NavItem[];
  defaultOpen?: boolean;
}

const NAV_SECTIONS: NavSection[] = [
  {
    title: 'Tableau de bord',
    icon: <LayoutDashboard size={18} />,
    items: [{ id: 'dashboard', label: 'Vue d\'ensemble', icon: <LayoutDashboard size={16} /> }],
    defaultOpen: true,
  },
  {
    title: 'Configuration',
    icon: <Building2 size={18} />,
    items: [
      { id: 'establishment', label: 'Établissement', icon: <Building2 size={16} /> },
      { id: 'disciplines', label: 'Disciplines & Coefficients', icon: <BookOpen size={16} /> },
      { id: 'students', label: 'Élèves', icon: <Users size={16} /> },
      { id: 'attendance-daily', label: 'Absences - Appel du jour', icon: <CalendarCheck size={16} /> },
      { id: 'attendance-summary', label: 'Absences - Bilan', icon: <BarChart3 size={16} /> },
    ],
    defaultOpen: true,
  },
  {
    title: 'Trimestre 1',
    icon: <PencilLine size={18} />,
    items: [
      { id: 'grades-t1', label: 'Saisie des notes', icon: <PencilLine size={16} /> },
      { id: 'bulletins-t1', label: 'Bulletins', icon: <FileText size={16} /> },
      { id: 'discipline-t1', label: 'Moyennes par discipline', icon: <BarChart3 size={16} /> },
      { id: 'ranking-t1', label: 'Classement', icon: <Trophy size={16} /> },
    ],
    defaultOpen: true,
  },
  {
    title: 'Trimestre 2',
    icon: <PencilLine size={18} />,
    items: [
      { id: 'grades-t2', label: 'Saisie des notes', icon: <PencilLine size={16} /> },
      { id: 'bulletins-t2', label: 'Bulletins', icon: <FileText size={16} /> },
      { id: 'discipline-t2', label: 'Moyennes par discipline', icon: <BarChart3 size={16} /> },
      { id: 'ranking-t2', label: 'Classement', icon: <Trophy size={16} /> },
    ],
  },
  {
    title: 'Trimestre 3',
    icon: <PencilLine size={18} />,
    items: [
      { id: 'grades-t3', label: 'Saisie des notes', icon: <PencilLine size={16} /> },
      { id: 'bulletins-t3', label: 'Bulletins', icon: <FileText size={16} /> },
      { id: 'discipline-t3', label: 'Moyennes par discipline', icon: <BarChart3 size={16} /> },
      { id: 'ranking-t3', label: 'Classement', icon: <Trophy size={16} /> },
    ],
  },
  {
    title: 'Rapports & Outils',
    icon: <Award size={18} />,
    items: [
      { id: 'ranking-annual', label: 'Classement annuel', icon: <Trophy size={16} /> },
      { id: 'annual-bulletins', label: 'Bulletins annuels', icon: <FileText size={16} /> },
      { id: 'id-cards', label: 'Cartes d\'identité scolaire', icon: <IdCardIcon size={16} /> },
      { id: 'pdf-reports', label: 'Rapports PDF', icon: <FileText size={16} /> },
      { id: 'backup', label: 'Sauvegarde & Restauration', icon: <Save size={16} /> },
    ],
    defaultOpen: true,
  },
];

function getTrimesterFromPage(page: PageId): number | null {
  if (page.includes('-t1')) return 1;
  if (page.includes('-t2')) return 2;
  if (page.includes('-t3')) return 3;
  return null;
}

function AppContent() {
  const { user, loading } = useAuth();
  const [currentPage, setCurrentPage] = useState<PageId>('dashboard');
  const [openSections, setOpenSections] = useState<Set<string>>(
    new Set(NAV_SECTIONS.filter((s) => s.defaultOpen).map((s) => s.title)),
  );
  const [sidebarOpen, setSidebarOpen] = useState(false);

  function toggleSection(title: string) {
    setOpenSections((prev) => {
      const next = new Set(prev);
      if (next.has(title)) next.delete(title);
      else next.add(title);
      return next;
    });
  }

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50">
        <div className="animate-spin rounded-full h-10 w-10 border-b-2 border-red-700" />
      </div>
    );
  }

  if (!user) {
    return <Login />;
  }

  function renderPage() {
    const trimester = getTrimesterFromPage(currentPage);
    switch (currentPage) {
      case 'dashboard':
        return <Dashboard onNavigate={(p) => setCurrentPage(p as PageId)} />;
      case 'establishment':
        return <Establishment />;
      case 'disciplines':
        return <Disciplines />;
      case 'students':
        return <Students />;
      case 'grades-t1':
      case 'grades-t2':
      case 'grades-t3':
        return <GradeEntry trimester={trimester!} />;
      case 'bulletins-t1':
      case 'bulletins-t2':
      case 'bulletins-t3':
        return <Bulletins trimester={trimester!} />;
      case 'discipline-t1':
      case 'discipline-t2':
      case 'discipline-t3':
        return <DisciplineReport trimester={trimester!} />;
      case 'ranking-t1':
      case 'ranking-t2':
      case 'ranking-t3':
        return <Ranking trimester={trimester!} />;
      case 'ranking-annual':
        return <Ranking annual />;
      case 'annual-bulletins':
        return <AnnualBulletins />;
      case 'id-cards':
        return <IdCards />;
      case 'pdf-reports':
        return <PdfReports />;
      case 'backup':
        return <BackupRestore />;
      case 'attendance-daily':
        return <AttendanceDaily />;
      case 'attendance-summary':
        return <AttendanceSummary />;
      case 'privacy':
        return <Privacy embedded onBack={() => setCurrentPage('dashboard')} />;
      default:
        return <Dashboard onNavigate={(p) => setCurrentPage(p as PageId)} />;
    }
  }

  const currentLabel =
    NAV_SECTIONS.flatMap((s) => s.items).find((i) => i.id === currentPage)?.label || 'SOLLE';

  return (
    <DataProvider>
      <div className="flex h-screen bg-gray-50">
        {/* Mobile overlay */}
        {sidebarOpen && (
          <div
            className="fixed inset-0 bg-black/50 z-30 lg:hidden"
            onClick={() => setSidebarOpen(false)}
          />
        )}

        {/* Sidebar */}
        <aside
          className={`fixed lg:static inset-y-0 left-0 z-40 w-72 bg-gradient-to-b from-red-700 via-red-800 to-red-900 text-white flex flex-col transition-transform duration-300 ${
            sidebarOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'
          }`}
        >
          {/* Logo */}
          <div className="px-6 py-5 border-b border-red-500/30">
            <div className="flex items-center gap-3">
              <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-yellow-400 via-yellow-500 to-green-600 flex items-center justify-center shadow-lg">
                <School className="w-7 h-7 text-white" />
              </div>
              <div>
                <h1 className="text-2xl font-black tracking-tight">SOLLE</h1>
                <p className="text-xs text-red-200">Gestion scolaire</p>
              </div>
            </div>
          </div>

          {/* Nav */}
          <nav className="flex-1 overflow-y-auto py-3 px-3 space-y-1">
            {NAV_SECTIONS.map((section) => {
              const isOpen = openSections.has(section.title);
              const hasActive = section.items.some((i) => i.id === currentPage);
              return (
                <div key={section.title}>
                  <button
                    onClick={() => toggleSection(section.title)}
                    className={`w-full flex items-center gap-2 px-3 py-2 rounded-lg text-sm font-semibold transition-colors ${
                      hasActive
                        ? 'bg-red-600/40 text-yellow-300'
                        : 'text-red-100 hover:bg-red-600/30'
                    }`}
                  >
                    {section.icon}
                    <span className="flex-1 text-left">{section.title}</span>
                    {isOpen ? <ChevronDown size={16} /> : <ChevronRight size={16} />}
                  </button>
                  {isOpen && (
                    <div className="ml-4 mt-1 space-y-0.5 border-l border-red-500/30 pl-3">
                      {section.items.map((item) => (
                        <button
                          key={item.id}
                          onClick={() => {
                            setCurrentPage(item.id);
                            setSidebarOpen(false);
                          }}
                          className={`w-full flex items-center gap-2 px-3 py-2 rounded-md text-sm transition-colors ${
                            currentPage === item.id
                              ? 'bg-yellow-400 text-red-900 font-semibold shadow-sm'
                              : 'text-red-100 hover:bg-red-600/30'
                          }`}
                        >
                          {item.icon}
                          <span>{item.label}</span>
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              );
            })}
          </nav>

          {/* Footer */}
          <div className="px-6 py-3 border-t border-red-500/30">
            <div className="flex items-center justify-center gap-1 text-xs mt-2">
              <span className="w-3 h-3 rounded-full bg-red-500" />
              <span className="w-3 h-3 rounded-full bg-yellow-400" />
              <span className="w-3 h-3 rounded-full bg-green-500" />
            </div>
            <p className="text-xs text-red-200 mt-1 text-center">Burkina Faso</p>
            <button
              onClick={() => setCurrentPage('privacy')}
              className="w-full flex items-center justify-center gap-1.5 text-xs text-red-200 hover:text-yellow-300 mt-2 transition-colors"
            >
              <Shield size={12} />
              Confidentialité
            </button>
          </div>
        </aside>

        {/* Main content */}
        <div className="flex-1 flex flex-col overflow-hidden">
          {/* Top bar */}
          <header className="bg-white border-b border-gray-200 px-4 lg:px-8 py-4 flex items-center gap-4 shadow-sm">
            <button
              onClick={() => setSidebarOpen(!sidebarOpen)}
              className="lg:hidden p-2 rounded-lg hover:bg-gray-100"
            >
              <ChevronRight className="w-5 h-5" />
            </button>
            <div className="flex items-center gap-3">
              <GraduationCap className="w-6 h-6 text-red-700" />
              <h2 className="text-lg lg:text-xl font-bold text-gray-800">{currentLabel}</h2>
            </div>
            <div className="ml-auto flex items-center gap-2">
              <span className="hidden sm:inline-flex items-center gap-1 text-xs px-3 py-1.5 rounded-full bg-green-100 text-green-700 font-medium">
                <span className="w-2 h-2 rounded-full bg-green-500" />
                {user.email === 'Poulma-Noogo' ? 'Poulma-Noogo' : user.email}
              </span>
            </div>
          </header>

          {/* Page content */}
          <main className="flex-1 overflow-y-auto p-4 lg:p-8">
            <LicenseBanner />
            <Suspense fallback={<div className="py-16 text-center text-gray-400">Chargement…</div>}>
              {renderPage()}
            </Suspense>
          </main>
        </div>
      </div>
    </DataProvider>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <AppContent />
    </AuthProvider>
  );
}

import { useState } from 'react';
import { useData } from '@/context/DataContext';
import { FileText, Download, FileSpreadsheet, Trophy, BarChart3, Award } from 'lucide-react';
import {
  computeTrimesterResults,
  computeDisciplineStats,
  computeAnnualResults,
} from '@/lib/calculations';
import {
  generateAllBulletinsPDF,
  generateAllDisciplineReportsPDF,
  generateRankingPDF,
  generateAnnualRankingPDF,
  generateClassStatsPDF,
  exportRankingExcel,
  exportAnnualRankingExcel,
} from '@/lib/pdf';
import type { Establishment } from '@/lib/db';

export default function PdfReports() {
  const { establishment, disciplines, students, grades } = useData();
  const [downloading, setDownloading] = useState<string | null>(null);

  const est = establishment as Establishment | null;

  const gradesForPdf = grades.map((g) => ({
    student_id: g.student_id,
    discipline_id: g.discipline_id,
    trimester: g.trimester,
    note: Number(g.note),
  }));

  async function handleAction(key: string, fn: () => Promise<void>) {
    if (!est) return;
    setDownloading(key);
    try {
      await fn();
    } finally {
      setDownloading(null);
    }
  }

  const reportButtons = [
    {
      label: 'Télécharger tous les bulletins PDF',
      description: 'Bulletins individuels pour chaque trimestre',
      icon: <FileText className="w-6 h-6" />,
      color: 'from-red-500 to-red-700',
      actions: [1, 2, 3].map((t) => ({
        label: `Trimestre ${t}`,
        key: `bulletins-t${t}`,
        onClick: () => handleAction(`bulletins-t${t}`, () => generateAllBulletinsPDF(est!, students, disciplines, gradesForPdf, t)),
      })),
    },
    {
      label: 'Télécharger le rapport de toutes les disciplines PDF',
      description: 'Statistiques par discipline pour chaque trimestre',
      icon: <BarChart3 className="w-6 h-6" />,
      color: 'from-yellow-400 to-yellow-600',
      actions: [1, 2, 3].map((t) => ({
        label: `Trimestre ${t}`,
        key: `disciplines-t${t}`,
        onClick: () => handleAction(`disciplines-t${t}`, () => {
          const stats = computeDisciplineStats(students, disciplines, grades, t);
          return generateAllDisciplineReportsPDF(est!, stats, t);
        }),
      })),
    },
    {
      label: 'Télécharger le classement du trimestre PDF',
      description: 'Classement général de la classe par trimestre',
      icon: <Trophy className="w-6 h-6" />,
      color: 'from-green-500 to-green-700',
      actions: [1, 2, 3].map((t) => ({
        label: `Trimestre ${t}`,
        key: `ranking-t${t}`,
        onClick: () => handleAction(`ranking-t${t}`, () => {
          const results = computeTrimesterResults(students, disciplines, grades, t);
          return generateRankingPDF(est!, results, t);
        }),
      })),
    },
    {
      label: 'Télécharger le classement annuel',
      description: 'Classement général sur l\'année scolaire',
      icon: <Award className="w-6 h-6" />,
      color: 'from-red-600 to-red-800',
      actions: [
        {
          label: 'Classement annuel PDF',
          key: 'annual-pdf',
          onClick: () => handleAction('annual-pdf', () => {
            const results = computeAnnualResults(students, disciplines, grades);
            return generateAnnualRankingPDF(est!, results);
          }),
        },
        {
          label: 'Classement annuel Excel',
          key: 'annual-excel',
          onClick: () => handleAction('annual-excel', () => exportAnnualRankingExcel(est!, students, disciplines, gradesForPdf)),
        },
      ],
    },
    {
      label: 'Télécharger les statistiques de la classe PDF',
      description: 'Tableau récapitulatif des statistiques par discipline',
      icon: <BarChart3 className="w-6 h-6" />,
      color: 'from-yellow-500 to-yellow-700',
      actions: [1, 2, 3].map((t) => ({
        label: `Trimestre ${t}`,
        key: `stats-t${t}`,
        onClick: () => handleAction(`stats-t${t}`, () => {
          const allStats = [1, 2, 3].map((tr) =>
            computeDisciplineStats(students, disciplines, grades, tr),
          );
          return generateClassStatsPDF(est!, allStats, t);
        }),
      })),
    },
    {
      label: 'Exporter le classement en Excel',
      description: 'Fichier Excel du classement par trimestre',
      icon: <FileSpreadsheet className="w-6 h-6" />,
      color: 'from-green-600 to-green-800',
      actions: [1, 2, 3].map((t) => ({
        label: `Trimestre ${t}`,
        key: `excel-t${t}`,
        onClick: () => handleAction(`excel-t${t}`, () => {
          const results = computeTrimesterResults(students, disciplines, grades, t);
          return exportRankingExcel(est!, results, t);
        }),
      })),
    },
  ];

  return (
    <div className="space-y-6 max-w-5xl mx-auto">
      <div className="bg-gradient-to-r from-red-700 via-red-800 to-red-900 rounded-2xl p-6 shadow-xl">
        <div className="flex items-center gap-3">
          <FileText className="w-8 h-8 text-yellow-400" />
          <div>
            <h2 className="text-2xl font-black text-white">Rapports PDF</h2>
            <p className="text-red-200 text-sm">Générez et téléchargez tous les documents PDF</p>
          </div>
        </div>
      </div>

      {!est && (
        <div className="flex items-center gap-2 p-4 rounded-xl bg-yellow-50 text-yellow-700 text-sm border border-yellow-200">
          <FileText className="w-5 h-5 flex-shrink-0" />
          <span>Configurez d'abord votre établissement (page Établissement) pour pouvoir générer des rapports.</span>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {reportButtons.map((report, idx) => (
          <div
            key={idx}
            className="bg-white rounded-2xl shadow-sm border border-gray-200 overflow-hidden hover:shadow-md transition-all"
          >
            <div className="p-5">
              <div className="flex items-start gap-4">
                <div className={`p-3 rounded-xl bg-gradient-to-br ${report.color} text-white shadow-md flex-shrink-0`}>
                  {report.icon}
                </div>
                <div className="flex-1">
                  <h3 className="font-bold text-gray-800 text-sm">{report.label}</h3>
                  <p className="text-xs text-gray-500 mt-1">{report.description}</p>
                </div>
              </div>
              <div className="flex flex-wrap gap-2 mt-4">
                {report.actions.map((action, aIdx) => (
                  <button
                    key={aIdx}
                    onClick={action.onClick}
                    disabled={!est || downloading === action.key}
                    className="flex items-center gap-1.5 px-3 py-2 rounded-lg bg-gray-100 hover:bg-red-700 hover:text-white text-sm font-medium text-gray-700 transition-all disabled:opacity-50"
                  >
                    {downloading === action.key ? (
                      <div className="animate-spin rounded-full h-3.5 w-3.5 border-b-2 border-gray-600" />
                    ) : (
                      <Download className="w-3.5 h-3.5" />
                    )}
                    {action.label}
                  </button>
                ))}
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

import { Shield, Database, Eye, Lock, HeartHandshake, ArrowLeft } from 'lucide-react';

interface Props {
  onBack?: () => void;
  embedded?: boolean;
}

const SECTIONS = [
  {
    icon: <Database size={20} />,
    title: '1. Données collectées',
    body: "Pour chaque élève, nous enregistrons : nom, prénom, matricule, sexe, date de naissance, photo, notes et absences. Pour les utilisateurs (enseignants et responsables), nous conservons l'e-mail et le numéro de téléphone.",
  },
  {
    icon: <Eye size={20} />,
    title: '2. Utilisation des données',
    body: "Les données servent uniquement à la gestion de l'école : suivi des élèves, édition des bulletins, calcul des moyennes et classements. Elles ne sont jamais vendues ni partagées à des fins publicitaires.",
  },
  {
    icon: <Shield size={20} />,
    title: '3. Accès aux données',
    body: "Seuls les utilisateurs autorisés de l'établissement peuvent consulter et modifier les données. Chaque accès nécessite un identifiant et un code personnel.",
  },
  {
    icon: <Lock size={20} />,
    title: '4. Sécurité',
    body: "La connexion est protégée et les sauvegardes sont chiffrées. L'accès à l'application est réservé aux comptes habilités par l'administration.",
  },
  {
    icon: <HeartHandshake size={20} />,
    title: '5. Vos droits',
    body: "Vous pouvez à tout moment demander l'exportation, la correction ou la suppression de vos données. Adressez votre demande à l'administration de l'établissement.",
  },
  {
    icon: <Shield size={20} />,
    title: '6. Contact',
    body: "Pour toute question relative à la protection des données, contactez l'administration de l'établissement. Cette politique peut être mise à jour ; la date de dernière mise à jour est indiquée ci-dessous.",
  },
];

export default function Privacy({ onBack, embedded = false }: Props) {
  return (
    <div className={`${embedded ? '' : 'min-h-screen bg-gray-50'}`}>
      <div className="max-w-3xl mx-auto px-4 py-8 sm:py-12">
        {!embedded && (
          <button
            onClick={onBack}
            className="flex items-center gap-2 text-sm text-gray-600 hover:text-gray-900 mb-6"
          >
            <ArrowLeft className="w-4 h-4" />
            Retour
          </button>
        )}

        <div className="text-center mb-8">
          <div className="inline-flex items-center justify-center w-14 h-14 rounded-2xl bg-gradient-to-br from-red-600 to-red-800 text-white shadow-lg mb-4">
            <Shield className="w-8 h-8" />
          </div>
          <h1 className="text-2xl sm:text-3xl font-black text-gray-900 tracking-tight">
            Politique de confidentialité
          </h1>
          <p className="text-sm text-gray-500 mt-2">
            Mise à jour : 29 novembre 2026
          </p>
        </div>

        <div className="space-y-4">
          {SECTIONS.map((section, i) => (
            <div
              key={i}
              className="bg-white rounded-xl border border-gray-200 p-5 sm:p-6 shadow-sm"
            >
              <div className="flex items-start gap-3">
                <div className="flex-shrink-0 w-10 h-10 rounded-lg bg-red-50 text-red-700 flex items-center justify-center">
                  {section.icon}
                </div>
                <div>
                  <h2 className="font-bold text-gray-800 mb-1">{section.title}</h2>
                  <p className="text-sm text-gray-600 leading-relaxed">{section.body}</p>
                </div>
              </div>
            </div>
          ))}
        </div>

        {embedded && onBack && (
          <div className="mt-8 text-center">
            <button
              onClick={onBack}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-red-700 text-white font-semibold hover:bg-red-800 transition-colors"
            >
              <ArrowLeft className="w-4 h-4" />
              Retour
            </button>
          </div>
        )}
      </div>
    </div>
  );
}

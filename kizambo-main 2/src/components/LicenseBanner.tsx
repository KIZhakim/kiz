import { useAuth } from '@/context/AuthContext';
import { PAYMENT } from '@/config/license';
import { AlertTriangle } from 'lucide-react';

/** Avertit 15 jours avant l'expiration de l'abonnement. */
export default function LicenseBanner() {
  const { license } = useAuth();
  if (!license || license.daysLeft > 15) return null;
  const msg = `Bonjour, je souhaite renouveler mon abonnement KIZAMBO (${license.payload.n}).`;
  return (
    <div className="mb-4 flex flex-wrap items-center gap-2 rounded-lg bg-amber-50 border border-amber-300 p-3 text-sm text-amber-900">
      <AlertTriangle className="w-4 h-4 shrink-0" />
      <span>
        Votre accès expire dans <b>{license.daysLeft} jour{license.daysLeft > 1 ? 's' : ''}</b> ({license.payload.exp}).
      </span>
      <a className="underline font-semibold" target="_blank" rel="noreferrer"
         href={`https://wa.me/${PAYMENT.whatsappNumber}?text=${encodeURIComponent(msg)}`}>
        Renouveler
      </a>
    </div>
  );
}

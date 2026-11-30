import { useState } from 'react';
import { useAuth } from '@/context/AuthContext';
import { PAYMENT } from '@/config/license';
import { School, KeyRound, Copy, MessageCircle, AlertCircle, Shield } from 'lucide-react';
import Privacy from '@/pages/Privacy';

export default function Login() {
  const { activate } = useAuth();
  const [code, setCode] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [accepted, setAccepted] = useState(false);
  const [showPrivacy, setShowPrivacy] = useState(false);
  const [copied, setCopied] = useState(false);

  const wa = `https://wa.me/${PAYMENT.whatsappNumber}?text=${encodeURIComponent(
    "Bonjour, j'ai payé mon abonnement KIZAMBO par Orange Money. Nom de l'école : … ; Formule : … ; ID de transaction : …",
  )}`;

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    if (!accepted) return setError('Acceptez la politique de confidentialité pour continuer.');
    setBusy(true);
    const r = await activate(code);
    if (r.error) setError(r.error);
    setBusy(false);
  }

  async function copyNumber() {
    try {
      await navigator.clipboard.writeText(PAYMENT.orangeMoneyNumber);
      setCopied(true);
    } catch { /* copie non disponible */ }
  }

  if (showPrivacy) return <Privacy embedded onBack={() => setShowPrivacy(false)} />;

  return (
    <div className="min-h-screen flex items-center justify-center p-4 bg-gradient-to-br from-red-700 via-red-800 to-red-900">
      <div className="w-full max-w-md bg-white rounded-2xl shadow-2xl p-6 space-y-5">
        <div className="text-center">
          <School className="w-10 h-10 text-red-700 mx-auto" />
          <h1 className="text-2xl font-bold text-gray-900 mt-2">KIZAMBO</h1>
          <p className="text-sm text-gray-500">Gestion scolaire · Activez votre accès</p>
        </div>

        <ol className="text-sm text-gray-700 space-y-3 list-decimal pl-5">
          <li>
            Choisissez une formule :{' '}
            {PAYMENT.plans.map((p) => (
              <span key={p.id} className="inline-block mr-2 font-semibold">
                {p.label} = {p.priceFcfa.toLocaleString('fr-FR')} FCFA
              </span>
            ))}
          </li>
          <li>
            Payez par <b>Orange Money</b> au{' '}
            <button type="button" onClick={copyNumber} className="inline-flex items-center gap-1 font-bold text-red-700 underline">
              {PAYMENT.orangeMoneyNumber} <Copy className="w-3.5 h-3.5" />
            </button>
            {copied && <span className="text-green-600 ml-1">copié</span>}. Gardez l'ID de transaction reçu par SMS.
          </li>
          <li>
            Envoyez-nous l'ID de transaction :{' '}
            <a href={wa} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 text-green-700 font-semibold underline">
              <MessageCircle className="w-4 h-4" /> WhatsApp
            </a>
            . Nous vous renvoyons votre code d'accès après vérification.
          </li>
          <li>Collez votre code ci-dessous.</li>
        </ol>

        <form onSubmit={submit} className="space-y-3">
          <textarea
            value={code}
            onChange={(e) => setCode(e.target.value)}
            rows={3}
            placeholder="KZ1.xxxxx.xxxxx"
            className="w-full border rounded-lg p-3 text-sm font-mono break-all"
            required
          />
          <label className="flex items-start gap-2 text-xs text-gray-600">
            <input type="checkbox" checked={accepted} onChange={(e) => setAccepted(e.target.checked)} className="mt-0.5" />
            <span>
              J'ai lu la{' '}
              <button type="button" onClick={() => setShowPrivacy(true)} className="underline text-red-700">
                politique de confidentialité
              </button>
              .
            </span>
          </label>
          {error && (
            <p className="flex items-center gap-2 text-sm text-red-700 bg-red-50 rounded-lg p-2">
              <AlertCircle className="w-4 h-4 shrink-0" /> {error}
            </p>
          )}
          <button disabled={busy} className="w-full bg-red-700 hover:bg-red-800 text-white font-semibold rounded-lg py-3 flex items-center justify-center gap-2 disabled:opacity-60">
            <KeyRound className="w-4 h-4" /> {busy ? 'Vérification…' : "Activer l'accès"}
          </button>
        </form>
        <p className="flex items-center justify-center gap-1 text-xs text-gray-400">
          <Shield className="w-3 h-3" /> Vos données restent sur votre appareil.
        </p>
      </div>
    </div>
  );
}

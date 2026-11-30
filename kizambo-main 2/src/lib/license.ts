/**
 * Licence d'accès signée (ECDSA P-256). Le propriétaire signe un code avec sa
 * clé PRIVÉE (jamais dans l'app) ; l'app ne contient que la clé PUBLIQUE et
 * peut donc vérifier un code hors ligne sans pouvoir en fabriquer un.
 * Format : KZ1.<charge utile base64url>.<signature base64url>
 */
export interface LicensePayload {
  v: 1;
  n: string; // nom du client / de l'école
  p: string; // formule (1an, 2ans)
  iat: string; // date d'émission AAAA-MM-JJ
  exp: string; // dernier jour valide AAAA-MM-JJ
}

export type LicenseResult =
  | { ok: true; payload: LicensePayload; daysLeft: number }
  | { ok: false; reason: string };

function b64uToBytes(s: string): Uint8Array {
  const b = s.replace(/-/g, '+').replace(/_/g, '/');
  const bin = atob(b + '='.repeat((4 - (b.length % 4)) % 4));
  return Uint8Array.from(bin, (c) => c.charCodeAt(0));
}

export async function verifyLicense(
  code: string,
  publicKey: JsonWebKey,
  now: Date = new Date(),
): Promise<LicenseResult> {
  const parts = code.trim().split('.');
  if (parts.length !== 3 || parts[0] !== 'KZ1') {
    return { ok: false, reason: "Code d'accès invalide." };
  }
  try {
    const key = await crypto.subtle.importKey(
      'jwk', publicKey, { name: 'ECDSA', namedCurve: 'P-256' }, false, ['verify'],
    );
    const signed = new TextEncoder().encode(`${parts[0]}.${parts[1]}`);
    const valid = await crypto.subtle.verify(
      { name: 'ECDSA', hash: 'SHA-256' }, key, b64uToBytes(parts[2]), signed,
    );
    if (!valid) return { ok: false, reason: "Code d'accès invalide." };

    const payload = JSON.parse(new TextDecoder().decode(b64uToBytes(parts[1]))) as LicensePayload;
    const end = Date.parse(`${payload.exp}T23:59:59Z`);
    if (isNaN(end)) return { ok: false, reason: "Code d'accès invalide." };
    if (end < now.getTime()) {
      return { ok: false, reason: `Accès expiré le ${payload.exp}. Renouvelez votre abonnement.` };
    }
    return { ok: true, payload, daysLeft: Math.ceil((end - now.getTime()) / 86400000) };
  } catch {
    return { ok: false, reason: "Code d'accès invalide." };
  }
}

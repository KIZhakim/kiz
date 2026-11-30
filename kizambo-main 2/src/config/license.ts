/** Paiement par Orange Money et formules d'abonnement. À ADAPTER avant publication. */
export const PAYMENT = {
  orangeMoneyNumber: '77385085', // Burkina Faso
  whatsappNumber: '22672888821', // WhatsApp de support, indicatif +226
  plans: [
    { id: '1an', label: '1 an', priceFcfa: 5000, days: 365 }, // PRIX EXEMPLE : à modifier
    { id: '2ans', label: '2 ans', priceFcfa: 9000, days: 730 }, // PRIX EXEMPLE : à modifier
  ],
} as const;

/** Clé PUBLIQUE de vérification des licences (la clé privée reste chez vous). */
export const LICENSE_PUBLIC_KEY: JsonWebKey = {"kty":"EC","crv":"P-256","x":"ImOdnXUyhHoeN1bXc_XU1nA2Zso6P8CXg9ELInzq6kw","y":"M5VFYihqO9kEO7EwqIZlugYHy09AjgPSMnsAAwEODhQ"};

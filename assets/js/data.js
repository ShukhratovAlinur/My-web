/* ==========================================================================
   NOCTUARY — Business data (single source of truth for commerce + config)
   ------------------------------------------------------------------------
   EDIT THIS FILE to change products, prices, shipping rules and contact
   details. Marketing prose lives in the HTML; anything a price, a cart or a
   filter depends on lives here. Prices are integers in cents (EUR).
   ========================================================================== */
window.NOCTUARY = window.NOCTUARY || {};
NOCTUARY.config = {
  currency: "EUR",
  locale: "en-IE",
  shipping: { flatCents: 900, freeOverCents: 15000, label: "Tracked courier, EU" },
  contact: {
    /* PLACEHOLDER — replace all four before launch (see HANDOVER.md) */
    email: "atelier@noctuary.example",
    phone: "+351 200 000 000",
    whatsapp: "351200000000",
    address: ["Travessa do Sal 12", "1200-000 Lisboa", "Portugal"]
  },
  hours: "Studio visits by appointment, Tue–Sat",
  /* Dev-only warning badges on unreplaced placeholder content.
     Automatically off on a real domain. */
  showPlaceholderFlags: ["localhost", "127.0.0.1", ""].indexOf(location.hostname) > -1
};

NOCTUARY.products = [
  {
    id: "alcova-07", index: "07", name: "Alcova", family: "Amber",
    tagline: "Warm amber, worn linen, skin at close range.",
    url: "product-alcova.html", img: "alcova", concentration: "24% extrait",
    variants: [
      { sku: "ALC-50", size: "50 ml extrait", price: 18500 },
      { sku: "ALC-09", size: "9 ml travel", price: 4800 }
    ]
  },
  {
    id: "verdigris-02", index: "02", name: "Verdigris", family: "Green Woody",
    tagline: "Fig leaf and vetiver over cold stone.",
    url: "product-verdigris.html", img: "verdigris", concentration: "22% extrait",
    variants: [
      { sku: "VER-50", size: "50 ml extrait", price: 17500 },
      { sku: "VER-09", size: "9 ml travel", price: 4600 }
    ]
  },
  {
    id: "oud-cendre-11", index: "11", name: "Oud Cendré", family: "Smoke Wood",
    tagline: "Ash, resin and rose, kept deliberately dry.",
    url: "product-oud-cendre.html", img: "oudcendre", concentration: "26% extrait",
    variants: [
      { sku: "OUD-50", size: "50 ml extrait", price: 21500 },
      { sku: "OUD-09", size: "9 ml travel", price: 5600 }
    ]
  },
  {
    id: "discovery-set", index: "00", name: "Discovery Set", family: "Set",
    tagline: "All three extraits, 2 ml each, credited against your first bottle.",
    url: "product-discovery.html", img: "discovery", concentration: "Mixed",
    variants: [{ sku: "DIS-05", size: "3 × 2 ml", price: 3200 }]
  }
];

/* Scents not currently in production — render as waitlist cards. */
NOCTUARY.archive = [
  { index: "04", name: "Sel", family: "Mineral Floral" },
  { index: "09", name: "Figue Noire", family: "Green Amber" }
];

/* PLACEHOLDER content — replace with real, attributable customer quotes or
   delete the section entirely. Never ship invented reviews. */
NOCTUARY.testimonials = [
  { quote: "It reads as skin rather than perfume. Two sprays lasts my whole working day.", who: "Placeholder attribution", isPlaceholder: true },
  { quote: "The travel size sold me the bottle. I liked being able to live with it first.", who: "Placeholder attribution", isPlaceholder: true },
  { quote: "Restrained in a way most amber scents are not. The dry-down is the reason I re-ordered.", who: "Placeholder attribution", isPlaceholder: true }
];

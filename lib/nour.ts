// Illustrative areas include each room’s private outdoor space.
// Keys follow the immutable demo IDs so renumbering a room keeps its design.
export const designs = [
  {
    name: "Suite Ambre",
    area: 55,
    room: "suite-ambre",
    bath: "bath-ambre",
    fr: "Baldaquin en cèdre et bassin en zellige",
    ar: "سرير بمظلة من الأرز وحوض زليج",
  },
  {
    name: "Chambre Safran",
    area: 34,
    room: "suite-safran",
    bath: "bath-safran",
    fr: "Lits jumeaux et douche en alcôve",
    ar: "سريران منفصلان ودش داخل قوس",
  },
  {
    name: "Suite Cèdre",
    area: 59,
    room: "suite-cedre",
    bath: "bath-cedre",
    fr: "Patio aux orangers et baignoire en cuivre",
    ar: "فناء بأشجار البرتقال وحوض نحاسي",
  },
  {
    name: "Chambre Jasmin",
    area: 34,
    room: "suite-jasmin",
    bath: "bath-jasmin",
    fr: "Jardin intérieur et méridienne ivoire",
    ar: "حديقة داخلية وأريكة عاجية",
  },
  {
    name: "Suite Majorelle",
    area: 68,
    room: "suite-majorelle",
    bath: "bath-majorelle",
    fr: "Grand lit central et hammam bleu cobalt",
    ar: "سرير كبير في الوسط وحمام أزرق",
  },
  {
    name: "Chambre Rose",
    area: 42,
    room: "suite-rose",
    bath: "bath-rose",
    fr: "Salon arrondi et tadelakt rose",
    ar: "صالون دائري وتدلاكت وردي",
  },
  {
    name: "Chambre Zellige",
    area: 39,
    room: "suite-zellige",
    bath: "bath-zellige",
    fr: "Lits jumeaux et mosaïques turquoise",
    ar: "سريران منفصلان وفسيفساء فيروزية",
  },
  {
    name: "Suite Atlas",
    area: 77,
    room: "suite-atlas",
    bath: "bath-atlas",
    fr: "Chambre surélevée, cheminée et patio",
    ar: "غرفة نوم مرتفعة ومدفأة وفناء",
  },
  {
    name: "Chambre Oud",
    area: 37,
    room: "suite-oud",
    bath: "bath-oud",
    fr: "Boiseries sculptées et hammam privé",
    ar: "خشب منحوت وحمام خاص",
  },
  {
    name: "Chambre Néroli",
    area: 47,
    room: "suite-neroli",
    bath: "bath-neroli",
    fr: "Terrasse végétale et salon bleu ciel",
    ar: "شرفة خضراء وصالون أزرق سماوي",
  },
  {
    name: "Penthouse Menthe",
    area: 114,
    room: "suite-menthe",
    bath: "bath-menthe",
    fr: "Piscine privée, pergola et salon d’angle",
    ar: "مسبح خاص وبرجولة وصالون ركني",
  },
  {
    name: "Penthouse Cannelle",
    area: 133,
    room: "suite-cannelle",
    bath: "bath-cannelle",
    fr: "Spa circulaire et salle à manger en terrasse",
    ar: "سبا دائري ومساحة طعام على الشرفة",
  },
];

export function designFor(id: string) {
  if (!/^nour-\d{3}$/.test(id)) return undefined;
  return designs[Number(id.slice(5)) - 101];
}

export const demoImages = new Set([
  ...designs.flatMap(({ room, bath }) => [room, bath]),
  "suite-olive",
  "suite-jardin",
  "terrace",
  "courtyard",
  "riad-nour",
]);

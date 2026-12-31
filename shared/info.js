// Public info from Google Maps (15 Nov 2026). See ../../business-info.md
export const info = {
  name: 'Waffle Truck',
  slogan: 'Good food. Good mood.',
  promise: 'Fait maison tous les jours · Des produits de qualité',
  address: 'Grand Mail, 1040 Bd Saint-Vincent-de-Paul',
  landmark: 'En face d’Action', // KOS, 18 Dec 2026
  city: '40990 Saint-Paul-lès-Dax',
  phone: '07 69 60 31 02',
  tel: '+33769603102',
  maps: 'https://maps.app.goo.gl/bZzdWJZgccyrbjD76',
  rating: 4.3,
  reviews: 220,
  since: 2019,
  // Opening hours given by KOS, 31 Dec 2026: 11h-18h from Monday to Saturday, closed on Sunday.
  // [label, text, weekday (0 = Sunday)] ; schedule = opening minutes per weekday (null = closed), used by the open/closed badge.
  hours: [
    ['Lundi', '11h – 18h', 1],
    ['Mardi', '11h – 18h', 2],
    ['Mercredi', '11h – 18h', 3],
    ['Jeudi', '11h – 18h', 4],
    ['Vendredi', '11h – 18h', 5],
    ['Samedi', '11h – 18h', 6],
    ['Dimanche', 'Fermé', 0],
  ],
  schedule: [null, [660, 1080], [660, 1080], [660, 1080], [660, 1080], [660, 1080], [660, 1080]],
  services: ['Sur place', 'À emporter', 'Livraison'],
  // Uber Eats store page, read 23 Nov 2026. Uber prices are higher than the kiosk: never show them here.
  uberEats: 'https://www.ubereats.com/fr/store/waffle-truck/DHx6ysFpVGKnBqg_wTnE5w',
  // Click & collect on Heustach (KOS, 17 Dec 2026). Two shop pages: Waffle Truck (1040 Bd St-Vincent-de-Paul)
  // and Ovni Food for the pressed burgers (980 Bd St-Vincent-de-Paul). Both checked: they load (HTTP 200).
  clickCollect: 'https://heustach.fr/saint-paul-les-dax/40990/waffle-truck/',
  clickCollectOvni: 'https://heustach.fr/saint-paul-les-dax/40990/ovni-food/',
  delivery: '12h – 17h45',
  tickets: ['Ticket Restaurant', 'Swile', 'UpDéjeuner', 'Bimpli'],
  // given by KOS, 20 Nov 2026
  socials: [
    ['Instagram', 'https://www.instagram.com/waffletruck/'],
    ['Facebook', 'https://www.facebook.com/Waffletruck40'],
  ],
}

// "Les chouchous": Uber's own top 3, in that order (KOS, read on the Uber Eats page 18 Dec 2026).
// Kiosk price only when the kiosk menu has it (menu.js); never the Uber price.
export const favoris = [
  { rank: 'N°1', name: 'Crousty Frites', text: 'Frites maison, poulet crousty, sauce cheddar et sauce blanche, oignons frits.', price: '9,90 €', photo: 'photo/ue-crousty-frites.webp' },
  { rank: 'N°2', name: 'Menu Kebab', text: 'Le kebab avec salade, tomates, oignons et sauce au choix. Frites maison et boisson.', price: '12,90 €', photo: 'photo/ue-menu-kebab.webp' },
  { rank: 'N°3', name: 'Crousty Riz', text: 'Riz blanc moelleux, tenders de poulet dorés, oignons frits, sauce maison, barbecue et aigre-douce.', price: '9,90 €', photo: 'photo/ue-crousty-riz.webp' },
]

// Owner's Uber Eats photos shown in "Livré chez toi" (23 Nov 2026). Names as on Uber Eats, no prices.
// 18 Dec 2026: Menu Crousty Barbecue removed (KOS).
export const surUber = [
  ['Duo Kebab', 'photo/ue-duo-kebab.webp'],
  ['2 Crousty Riz', 'photo/ue-2-crousty-riz.webp'],
  ['Bubble Banane Nutella', 'photo/ue-bubble-banane-nutella.webp'], // 18 Dec 2026: took the place of Crousty Riz, now a chouchou
  ['Tenders', 'photo/ue-tenders.webp'],
  ['Nuggets', 'photo/ue-nuggets.webp'],
  ['Bubble Bowl Nutella Bueno Banane', 'photo/ue-bubble-bowl-nutella-bueno-banane.webp'],
]

// Short paraphrases of public Google reviews (not verbatim quotes).
export const reviews = [
  { text: 'Les burgers pressés sont top : le pain pressé et le fromage fondu font toute la différence.', who: 'Avis Google' },
  { text: 'Une équipe super sympa, on revient avec plaisir.', who: 'Avis Google' },
  { text: 'Les trompe-l’œil sont aussi beaux que bons. Une vraie découverte.', who: 'Avis Google' },
  { text: 'Parfait pour une pause goûter, les boissons chaudes sont excellentes.', who: 'Avis Google' },
]

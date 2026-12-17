/* Contenus par défaut de l'invitation.
   Ce que l'on enregistre dans /admin (data/config.json) remplace ces valeurs, champ par champ. */
window.DEF = {
  bride: 'Anaïs',
  groom: 'Franck',
  families: 'Konan & Komena',
  dateISO: '2027-01-16T15:00:00Z',          // début du compte à rebours (Abidjan = UTC+0)
  dateLabel: 'Samedi 16 janvier 2027',
  city: "Abidjan · Côte d'Ivoire",
  intro: "Les familles KONAN et KOMENA ont l'immense joie de vous faire part du mariage de leurs enfants {mariee} et {marie}, et vous prient de leur faire l'honneur de votre présence en ce jour béni.",
  quote: "« L'amour est patient, il est plein de bonté. »",
  quoteRef: '1 Corinthiens 13:4',
  ev0hour: '15h', ev0title: 'Mariage civil', ev0place: 'Mairie de Koumassi, Abidjan',
  ev0maps: 'https://www.google.com/maps/search/?api=1&query=Mairie+de+Koumassi+Abidjan',
  ev1hour: '18h', ev1title: 'Réception', ev1place: 'Base aérienne de Port-Bouët, Abidjan',
  ev1maps: 'https://www.google.com/maps/search/?api=1&query=Base+a%C3%A9rienne+Port-Bou%C3%ABt+Abidjan',
  hidden: ['gift', 'wishlist'],                         // blocs masqués par défaut (voir /admin, « Blocs à afficher »)
  giftTitle: 'Votre présence est notre plus beau cadeau',
  giftText: 'Si vous souhaitez nous témoigner votre affection, une urne sera à votre disposition lors de la réception. Vos enveloppes nous aideront à concrétiser nos projets. Merci du fond du cœur.',
  dressTitle: 'Chic et élégant',
  dressText: 'Nous serons ravis de vous voir dans les couleurs de la journée.',
  deadline: 'samedi 2 janvier 2027',
  contact: 'Landry · +225 07 58 76 26 23',
  musicVol: 55,    // volume de départ (0 à 100)
  musicStart: 0,   // début de l'extrait, en secondes
  musicEnd: 0,     // fin de l'extrait en secondes (0 = jusqu'à la fin)
  colors: {        // couleurs de chaque partie (modifiables dans /admin) · premier thème : vert émeraude
    coverBg: '#0a3328', coverText: '#fbf1ec', env: '#0f4a39',
    heroBg: '#0a3328', heroText: '#fbf1ec', heroNames: '#e8c39a',
    motBg: '#fbf1ec', motText: '#0a3328',
    progBg: '#fffdfa', progText: '#0a3328',
    dressBg: '#0a3328', dressText: '#fbf1ec',
    galBg: '#0a3328', galText: '#fbf1ec',
    rsvpBg: '#f3d6cc', rsvpText: '#0a3328',
    footBg: '#0a3328', footText: '#f3d6cc',
    accent: '#c9965f', btn: '#0a3328', btnText: '#fbf1ec', petal: '#e7b7a6', petal2: '#f3d6cc'
  },

  heroPhoto: 45,   // intensité de la photo d'accueil (0 à 100)
  heroFocus: '50% 50%',
  photoFocus: [],
  music: null,     // fichier envoyé depuis /admin, sinon public/musique.mp3
  hero: null,      // photo d'accueil envoyée depuis /admin, sinon public/photos/hero.jpg
  photos: []       // photos envoyées depuis /admin, sinon public/photos/1.jpg … 6.jpg
};

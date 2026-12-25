// Single source of truth for event details shown across the site.
export const EVENT = {
  name: 'Party With The Squad',
  edition: 'All White Party',
  subtitle: 'Beach House Ilashe Edition',
  // Dec 28, 2PM West Africa Time (UTC+1)
  startsAt: '2026-12-28T14:00:00+01:00',
  dateLabel: 'Monday, Dec 28',
  venue: 'Beach House, Ilashe',
  price: '₦63,500',
  includes: ['Boat cruise to & from the island', 'Beach house access', 'Pool, lawn & good vibes'],
  phones: ['+234 905 942 8941', '+234 814 404 2706', '+234 903 765 8955', '+234 806 255 9896'],
};

// Boat details, used in the boat email.
export const BOAT = {
  pickup: '9A Wole Olateju Crescent, Lekki Phase 1, Lagos',
  leaves: '12:45 PM',
  back: '7:30 PM',
};

export const SESSIONS = {
  day: { key: 'day', label: 'Day Gang', time: '2PM – 7PM' },
  extended: { key: 'extended', label: 'Pre-After Party Access', time: '2PM – 9PM' },
};

export const sessionLabel = (k) => {
  const s = SESSIONS[k];
  return s ? `${s.label} · ${s.time}` : k;
};

// Merch for the shop. Prices are placeholders: change before going live.
// Product photos: drop files named after the id into public/merch/ (e.g. public/merch/tee.jpg).
// Until a photo exists, the card shows a drawn mockup.
export const MERCH_WHATSAPP = '+234 814 404 2706';
// true = the whole shop shows "Sold out", with no prices or ordering. Set to false to sell again.
// To sell out a single item instead, add soldOut: true to it below.
export const MERCH_SOLD_OUT = true;
export const MERCH_CATEGORIES = ['Tops', 'Headwear', 'Accessories'];
// Shades, tote and fan are hidden until their photos are in public/merch/ (prompts in MERCH-PROMPTS.md). Uncomment to show.
export const MERCH = [
  { id: 'tee', name: 'Squad Tee', note: 'Heavyweight cotton', price: 18000, category: 'Tops', tag: 'Bestseller', sizes: ['S', 'M', 'L', 'XL', 'XXL'] },
  { id: 'shirt', name: 'Linen Resort Shirt', note: 'Camp collar, gold PWTS', price: 28000, category: 'Tops', tag: 'New', sizes: ['S', 'M', 'L', 'XL', 'XXL'] },
  { id: 'hat', name: 'Bucket Hat', note: 'White twill, gold logo', price: 12000, category: 'Headwear' },
  // { id: 'shades', name: 'Squad Shades', note: 'White frame, gold lens', price: 9000, category: 'Accessories', tag: 'New' },
  // { id: 'tote', name: 'Island Tote', note: 'Canvas, fits a towel', price: 10000, category: 'Accessories' },
  // { id: 'fan', name: 'Hand Fan', note: 'For the 3PM heat', price: 5000, category: 'Accessories' },
];
export const naira = (n) => `₦${n.toLocaleString('en-NG')}`;

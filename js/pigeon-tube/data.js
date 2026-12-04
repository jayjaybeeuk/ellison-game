export const LEAGUE_SHORT = {
  Platinum: 'Plat',
  Diamond: 'Diam',
  Grandmaster: 'GM',
  Legend: 'Leg',
  Mythic: 'Myth',
  'SUPER GOD': 'S GOD',
  'HYPER GOD': 'H GOD',
  'ULTRA GOD': 'U GOD',
  INFINITY: '\u221e',
  'BEYOND INFINITY': 'BEYOND \u221e',
};

export const VIDEO_TYPES = [
  { n: 'Bread Dance', base: 100 },
  { n: 'Pigeon Rap', base: 300 },
  { n: 'Pigeon Fashion', base: 500 },
  { n: 'Pigeon Vlog', base: 1000 },
  { n: 'Beach Pigeon', base: 5000 },
  { n: 'Space Pigeon', base: 20000 },
];

export const MUSIC_TYPES = [
  { n: 'Pigeon Pop', base: 500 },
  { n: 'Pigeon Rap Song', base: 1500 },
  { n: 'Rock Pigeon', base: 5000 },
  { n: 'Classical Pigeon', base: 20000 },
];

export const CITIES = [
  { name: 'London', emoji: 'UK', unlock: 0, mult: 1, fav: 'Bread Dance', desc: 'Home!' },
  { name: 'Paris', emoji: 'FR', unlock: 10000, mult: 1.5, fav: 'Pigeon Fashion', desc: 'Fancy!' },
  { name: 'Tokyo', emoji: 'JP', unlock: 100000, mult: 2, fav: 'Pigeon Rap', desc: 'Super fans!' },
  { name: 'New York', emoji: 'US', unlock: 1000000, mult: 3, fav: 'Pigeon Vlog', desc: 'Big city!' },
  { name: 'Sydney', emoji: 'AU', unlock: 10000000, mult: 5, fav: 'Beach Pigeon', desc: 'Beach!' },
  { name: 'Moon Base', emoji: 'MOON', unlock: 100000000, mult: 10, fav: 'Space Pigeon', desc: 'Alien fans!' },
];

export const QUESTS = [
  { id: 'post3', text: 'Post 3 videos', target: 3, reward: 1000, emoji: 'VID' },
  { id: 'mail5', text: 'Open 5 fan mail', target: 5, reward: 500, emoji: 'MAIL' },
  { id: 'music1', text: 'Make 1 song', target: 1, reward: 2000, emoji: 'MUSIC' },
  { id: 'battle1', text: 'Win 1 Live Battle', target: 1, reward: 1500, emoji: 'BATTLE' },
  { id: 'bread1', text: 'Tap 1 Golden Bread', target: 1, reward: 5000, emoji: 'BREAD' },
];

export const PRESTIGE_ITEMS = [
  { id: 'autoUpload', name: 'AUTO-UPLOAD', desc: 'Posts a video every 60s!', cost: 1 },
  { id: 'neverLose', name: 'NEVER LOSE SUBS', desc: 'Haters can NEVER steal subs!', cost: 2 },
  { id: 'goldenMic', name: 'GOLDEN MIC', desc: 'x2 views FOREVER!', cost: 3 },
  { id: 'doubleCoins', name: 'DOUBLE COINS', desc: 'ALL coins x2!', cost: 5 },
  { id: 'instantViral', name: 'INSTANT VIRAL', desc: 'Every 10th video VIRAL (x10)!', cost: 10 },
];

export const ACHIEVEMENTS_LIST = [
  'First Video!',
  '100 Subs!',
  '1M Views!',
  'Pet Lv.10!',
  'Wave 100!',
  'Wave 500!',
  'Pigeon Slayer!',
  'Shader Owner!',
  'Moon Base!',
  'Prestige 1!',
  'BEYOND INFINITY!',
  'Bread King!',
];

export const SHADERS = {
  neon: { name: 'Neon', card: 'shader-neon-card', css: 'neon', desc: 'Black + Neon!', emoji: 'NEON', label: 'Neon black gold', price: '500' },
  rainbow: { name: 'Rainbow', card: 'shader-rainbow-card', css: 'rainbow', desc: 'Pink + Cyan!', emoji: 'RAINBOW', label: 'Rainbow pink cyan', price: '500' },
  fire: { name: 'Fire', card: 'shader-fire-card', css: 'fire', desc: 'Orange + Red!', emoji: 'FIRE', label: 'Fire orange red', price: '500' },
  ice: { name: 'Ice', card: 'shader-ice-card', css: 'ice', desc: 'Blue + Snow!', emoji: 'ICE', label: 'Ice blue', price: '500' },
  gold: { name: 'Gold', card: 'shader-gold-card', css: 'gold', desc: 'Gold + Stars!', emoji: 'GOLD', label: 'Gold yellow', price: '500' },
  dark: { name: 'Dark', card: 'shader-dark-card', css: 'dark', desc: 'Dark Purple + Moon!', emoji: 'DARK', label: 'Dark purple', price: '500' },
};

export const TD_TOWERS = {
  bread: { name: 'Bread', cost: 100, dmg: 10, spd: 600, range: 1, color: '#FFD700', emoji: 'BREAD' },
  chilli: { name: 'Chilli', cost: 200, dmg: 30, spd: 400, range: 1, color: '#FF6B00', emoji: 'CHILLI' },
  cosmic: { name: 'Cosmic', cost: 1000, dmg: 300, spd: 250, range: 2, color: '#A855F7', emoji: 'COSMIC' },
  rainbow: { name: 'Rainbow', cost: 1500, dmg: 500, spd: 200, range: 2, color: '#FF00FF', emoji: 'RAINBOW' },
  god: { name: 'GOD', cost: 50000, dmg: 5000, spd: 120, range: 3, color: '#FFD700', emoji: 'GOD' },
  lightninggod: { name: 'Lightning God', cost: 100000, dmg: 10000, spd: 100, range: 3, color: '#FFFF00', emoji: 'LIGHT' },
  doom: { name: 'Doom Loaf', cost: 500000, dmg: 2000, spd: 50, range: 3, color: '#FF0000', emoji: 'DOOM', fire: true },
  galaxy: { name: 'Galaxy Destroyer', cost: 5000000, dmg: 10000, spd: 25, range: 4, color: '#000', emoji: 'GALAXY' },
};

export const TD_PATH = [0, 1, 2, 3, 4, 5, 6, 13, 20, 27, 26, 25, 24, 23, 22, 21, 28, 35, 42, 43, 44, 45, 46, 47, 48];

export const PIGEON_MELODIES = [
  [523, 659, 784, 659, 523, 659, 784, 1046],
  [440, 494, 523, 587, 659, 587, 523, 440],
  [784, 880, 1046, 880, 784, 659, 523, 659],
  [392, 523, 659, 784, 659, 523, 392, 523],
];

export const PIGEON_LYRICS = [
  "🐦 Coo coo, I'm a pigeon star! 🍞",
  "🎵 Bread bread bread, I'm flying high!",
  '👑 King Pigeon, best in town!',
  '🍞 Dance dance, bread dance now!',
  '🎤 Pigeon rap, yeah yeah yeah!',
  '🌈 Rainbow pigeon, shining bright!',
  '💎 Diamond bread, so shiny!',
  '🏆 Number one, PigeonTube!',
];

export const BREAD_TYPES = [
  { id: 'white', name: 'White Bread', emoji: '🍞', price: 15, unlock: 1, color: '#FFF3CD' },
  { id: 'golden', name: 'Golden Bread', emoji: '🌟🍞', price: 50, unlock: 1, color: '#FFD700' },
  { id: 'chocolate', name: 'Chocolate Bread', emoji: '🍫🍞', price: 100, unlock: 2, color: '#8B4513' },
  { id: 'spicy', name: 'Spicy Bread', emoji: '🌶️🍞', price: 200, unlock: 3, color: '#FF6B00' },
  { id: 'rainbow', name: 'Rainbow Bread', emoji: '🌈🍞', price: 500, unlock: 4, color: '#FF00FF' },
  { id: 'diamond', name: 'Diamond Bread', emoji: '💎🍞', price: 5000, unlock: 5, color: '#00CCFF' },
];

export const CUSTOMERS = ['🧍', '🧍‍♀️', '🧍‍♂️', '👵', '👴', '👧', '👦', '🧑‍🎤', '👩‍🍳', '🦸'];

export const DEFAULT_RIVALS = [
  { name: 'Baker Bob', emoji: '👨‍🍳', score: 120000, earned: 80000, sold: 1200, day: 12, rating: 4.8, shop: "Bob's Bakery", secret: 'Bob uses GOLDEN flour!', special: 'Golden Bread', specialPrice: 40, stock: 50, visits: 0 },
  { name: 'Queen Crust', emoji: '👸', score: 95000, earned: 65000, sold: 1000, day: 10, rating: 4.6, shop: 'Royal Crust', secret: 'Queen adds sparkles!', special: 'Rainbow Bread', specialPrice: 450, stock: 30, visits: 0 },
  { name: 'Loaf Lord', emoji: '🦸', score: 80000, earned: 55000, sold: 900, day: 9, rating: 4.5, shop: 'Loaf Palace', secret: 'Lord bakes at midnight!', special: 'Spicy Bread', specialPrice: 180, stock: 40, visits: 0 },
  { name: 'Dough Queen', emoji: '👩‍🍳', score: 65000, earned: 45000, sold: 800, day: 8, rating: 4.2, shop: 'Dough Delight', secret: 'Queen uses chocolate!', special: 'Chocolate Bread', specialPrice: 90, stock: 60, visits: 0 },
  { name: 'Pigeon Pete', emoji: '🐦', score: 50000, earned: 35000, sold: 600, day: 7, rating: 4.0, shop: "Pete's Pigeon Bread", secret: 'Pete is a pigeon too!', special: 'White Bread', specialPrice: 12, stock: 80, visits: 0 },
  { name: 'Crumb King', emoji: '👑', score: 35000, earned: 25000, sold: 400, day: 5, rating: 3.8, shop: 'Crumb Castle', secret: 'King hides crumbs!', special: 'Golden Bread', specialPrice: 45, stock: 35, visits: 0 },
  { name: 'Tiny Baker', emoji: '🧒', score: 15000, earned: 10000, sold: 200, day: 3, rating: 3.5, shop: 'Tiny Loaf', secret: 'Tiny bakes tiny bread!', special: 'White Bread', specialPrice: 10, stock: 100, visits: 0 },
];

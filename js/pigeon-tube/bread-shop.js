import { BREAD_TYPES } from './data.js';

export function breadScore(BREAD) {
  return Math.floor(BREAD.totalEarned + BREAD.totalSold * 10 + BREAD.rating * 1000 + BREAD.day * 500);
}

export function breadPriceFor(BREAD, type, now = Date.now()) {
  const t = BREAD_TYPES.find((x) => x.id === type) || BREAD_TYPES[0];
  let p = t.price + (BREAD.oven - 1) * 5 + BREAD.decor * 10;
  if (BREAD.rush && now < BREAD.rushUntil) p *= 2;
  return p;
}

export function breadPrice(BREAD, now = Date.now()) {
  return breadPriceFor(BREAD, BREAD.recipes[0] || 'white', now);
}

export function getBreadLeaderboard(BREAD, S, RIVALS) {
  const you = {
    name: (S.channel || 'Pigeon Star').slice(0, 20),
    emoji: '🐦',
    score: breadScore(BREAD),
    earned: BREAD.totalEarned,
    sold: BREAD.totalSold,
    day: BREAD.day,
    rating: BREAD.rating,
    shop: 'YOUR SHOP!',
    isYou: true,
  };
  const all = [...RIVALS, you].sort((a, b) => b.score - a.score);
  return { all, you, rank: all.findIndex((x) => x.isYou) + 1 };
}

export function sellBreadAction(BREAD, S, n, now = Date.now()) {
  if (BREAD.bread < n || n <= 0) return { ok: false, earn: 0, goalDone: false };
  const type = BREAD.recipes[BREAD.recipes.length - 1] || 'white';
  const price = breadPriceFor(BREAD, type, now);
  const earn = price * n;
  BREAD.bread -= n;
  BREAD.totalSold += n;
  BREAD.soldToday += n;
  BREAD.totalEarned += earn;
  BREAD.customers += n;
  S.coins += earn;
  BREAD.rating = Math.min(5, BREAD.rating + n * 0.01);
  return { ok: true, earn, goalDone: BREAD.soldToday >= BREAD.goal };
}

export function serveCustomerAction(BREAD, S, rng = Math.random) {
  if (BREAD.bread <= 0) return { ok: false, tip: 0 };
  const tip = Math.floor(rng() * 200) + 50 + Math.floor(BREAD.rating * 20);
  BREAD.bread--;
  BREAD.totalSold++;
  BREAD.soldToday++;
  BREAD.tips += tip;
  BREAD.totalEarned += tip;
  BREAD.customers++;
  S.coins += tip;
  BREAD.rating = Math.min(5, BREAD.rating + 0.05);
  return { ok: true, tip };
}

export function upgradeOvenAction(BREAD, S) {
  const cost = 500 * BREAD.oven;
  if (S.coins < cost) return { ok: false, cost };
  S.coins -= cost;
  BREAD.oven++;
  return { ok: true, cost, level: BREAD.oven };
}

export function buyDecorAction(BREAD, S) {
  const cost = 300 * (BREAD.decor + 1);
  if (S.coins < cost) return { ok: false, cost };
  S.coins -= cost;
  BREAD.decor++;
  BREAD.rating = Math.min(5, BREAD.rating + 0.5);
  return { ok: true, cost, decor: BREAD.decor };
}

export function buySignAction(BREAD, S) {
  if (BREAD.sign >= 1) return { ok: false, alreadyOwned: true };
  if (S.coins < 800) return { ok: false, alreadyOwned: false };
  S.coins -= 800;
  BREAD.sign = 1;
  BREAD.customers += 20;
  return { ok: true };
}

export function hireWorkerAction(BREAD, S) {
  if (S.coins < 1000) return { ok: false };
  S.coins -= 1000;
  BREAD.workers++;
  return { ok: true, workers: BREAD.workers };
}

export function buyRecipeAction(BREAD, S) {
  const next = BREAD_TYPES.find((t) => !BREAD.recipes.includes(t.id));
  if (!next) return { ok: false, allOwned: true };
  const cost = 1500 * BREAD.recipes.length;
  if (S.coins < cost) return { ok: false, allOwned: false, cost };
  S.coins -= cost;
  BREAD.recipes.push(next.id);
  return { ok: true, recipe: next, cost };
}

export function refreshRivalsAction(RIVALS, rng = Math.random) {
  RIVALS.forEach((r) => {
    const gain = Math.floor(500 + rng() * 3000 + r.day * 100);
    r.score += gain;
    r.earned += gain;
    r.sold += Math.floor(gain / 50);
    r.day += 1;
    r.rating = Math.min(5, r.rating + 0.05);
    r.stock = Math.min(100, r.stock + 20);
  });
}

export function nextBreadDayAction(BREAD, S, RIVALS, rng = Math.random) {
  if (BREAD.soldToday < BREAD.goal) {
    return { ok: false, remaining: BREAD.goal - BREAD.soldToday };
  }
  const bonus = 500 * BREAD.day + Math.floor(BREAD.rating * 200);
  S.coins += bonus;
  BREAD.day++;
  BREAD.goal = 10 + BREAD.day * 5;
  BREAD.soldToday = 0;
  BREAD.customers += 10;
  refreshRivalsAction(RIVALS, rng);
  return { ok: true, day: BREAD.day, bonus };
}

export function buyFromRivalAction(BREAD, S, rival, type, price, now = Date.now()) {
  if (S.coins < price) return { ok: false, reason: 'coins' };
  if (rival.stock <= 0) return { ok: false, reason: 'stock' };
  S.coins -= price;
  rival.stock--;
  BREAD.bread++;
  BREAD.totalBaked++;
  rival.score += price;
  rival.earned += price;
  rival.sold++;
  const myPrice = breadPriceFor(BREAD, type, now);
  return { ok: true, myPrice, profit: myPrice - price };
}

export function copyRivalRecipeAction(BREAD, S, rival, rng = Math.random) {
  if (S.coins < 500) return { ok: false, reason: 'coins' };
  const rivalType =
    BREAD_TYPES.find((t) => t.name === rival.special) || BREAD_TYPES[Math.floor(rng() * BREAD_TYPES.length)];
  if (BREAD.recipes.includes(rivalType.id)) {
    return { ok: false, reason: 'owned', recipe: rivalType };
  }
  S.coins -= 500;
  BREAD.recipes.push(rivalType.id);
  return { ok: true, recipe: rivalType };
}

export function resolveRivalChallenge(BREAD, S, rival, rng = Math.random) {
  const myPower =
    BREAD.rating * 20 + BREAD.oven * 10 + BREAD.day * 5 + BREAD.recipes.length * 10 + BREAD.workers * 5;
  const rivalPower = rival.rating * 20 + rival.day * 5 + 30 + rng() * 20;
  if (myPower >= rivalPower) {
    S.coins += 5000;
    BREAD.totalEarned += 2000;
    rival.score = Math.max(0, rival.score - 2000);
    rival.earned = Math.max(0, rival.earned - 2000);
    return { won: true };
  }
  S.coins = Math.max(0, S.coins - 1000);
  rival.score += 1000;
  return { won: false };
}

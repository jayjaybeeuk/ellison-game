import {
  VIDEO_TYPES,
  MUSIC_TYPES,
  CITIES,
  QUESTS,
  PRESTIGE_ITEMS,
  ACHIEVEMENTS_LIST,
  SHADERS,
  TD_TOWERS,
  BREAD_TYPES,
  CUSTOMERS,
} from './data.js';
import {
  clampSave,
  loadAllState,
  saveMainState,
  saveBreadState,
  saveRivalsState,
} from './storage.js';
import {
  fmt,
  leagueFor,
  leagueShort,
  leagueMult,
  cityMult,
  petMult,
  prestigeMult,
  shopMult,
  getCompletion,
  completionMult,
  completionCoinMult,
  claimCompletionBonuses,
  antiSpam,
  ensureDailyQuests,
  advanceQuest,
  claimQuestAction,
  checkPetLevel,
  uploadVideoAction,
  releaseSongAction,
  resolveBattleAction,
  performPrestigeAction,
} from './logic.js';
import {
  tdWaveClearBonus,
  placeOrUpgradeTower,
  createWaveEnemies,
  stepTowerDefense,
} from './tower-defense.js';
import {
  breadScore,
  breadPriceFor,
  breadPrice,
  getBreadLeaderboard,
  sellBreadAction,
  serveCustomerAction,
  upgradeOvenAction,
  buyDecorAction,
  buySignAction,
  hireWorkerAction,
  buyRecipeAction,
  refreshRivalsAction,
  nextBreadDayAction,
  buyFromRivalAction,
  copyRivalRecipeAction,
  resolveRivalChallenge,
} from './bread-shop.js';
import {
  createFlappyState,
  stepFlappy,
  createCatchState,
  stepCatch,
  createRaceState,
  stepRace,
} from './minigames.js';
import { createMediaPlayer } from './media-player.js';

const loaded = loadAllState();
let S = loaded.S;
const TD = loaded.TD;
const ACHIEVEMENTS = loaded.achievements;
const ownedShaders = loaded.ownedShaders;
let activeShader = loaded.activeShader;
const BREAD = loaded.bread;
const RIVALS = loaded.rivals;
const _leaderPrizesClaimed = loaded.leaderPrizesClaimed;

const _flappy = createFlappyState(loaded.flappyBest);
const _catch = createCatchState(loaded.catchBest);
const _race = createRaceState(loaded.raceWins);

let _autoStarted = false;
let _breadActive = false;
let _lastAutoVideo = 0;
let _toastTimer = null;
let _chestOpen = false;
let _tdBusy = false;
let _mailBusy = false;
let _lastFreeCoins = 0;
let _petBusy = false;
let _lastGemExchange = 0;
let _lastBattle = 0;
let _saveWarned = false;
let _waveBusy = false;
let _lastTyping = 0;
let _nextPopupTimer = null;
let _nextPopupShown = false;
let _rivalChallenge = null;
let _vSel = 0;
let _mSel = 0;
let _opp = 100;

document.addEventListener('input', () => {
  _lastTyping = Date.now();
});

function isTyping() {
  return (
    Date.now() - _lastTyping < 3000 ||
    (document.activeElement &&
      (document.activeElement.tagName === 'INPUT' || document.activeElement.tagName === 'TEXTAREA'))
  );
}

function showToast(t) {
  const el = document.getElementById('toast');
  if (!el) return;
  el.innerText = t;
  el.style.display = 'block';
  if (_toastTimer) clearTimeout(_toastTimer);
  _toastTimer = setTimeout(() => {
    el.style.display = 'none';
  }, 2500);
}

function playDing() {
  try {
    const AudioContextClass = window.AudioContext || window.webkitAudioContext;
    const a = new AudioContextClass();
    const o = a.createOscillator();
    o.frequency.value = 880;
    o.connect(a.destination);
    o.start();
    o.stop(a.currentTime + 0.15);
  } catch {
    // ignore audio errors
  }
}

function fireConfetti(n = 80) {
  for (let i = 0; i < n; i++) {
    const d = document.createElement('div');
    d.style.cssText = `position:fixed;top:-10px;left:${Math.random() * 100}vw;width:10px;height:10px;background:${['#ffd700', '#ff6b9d', '#3498db', '#2ecc71'][i % 4]};z-index:100`;
    document.body.appendChild(d);
    let y = 0;
    const iv = setInterval(() => {
      y += 8;
      d.style.top = y + 'px';
      if (y > innerHeight) {
        clearInterval(iv);
        d.remove();
      }
    }, 20);
  }
}

function save() {
  const ok = saveMainState({ S, TD, ownedShaders, activeShader, achievements: ACHIEVEMENTS });
  if (!ok && !_saveWarned) {
    _saveWarned = true;
    showToast('Storage full!');
  }
  return ok;
}

function saveBread() {
  return saveBreadState(BREAD);
}

function saveRivals() {
  return saveRivalsState(RIVALS, _leaderPrizesClaimed);
}

const mediaPlayer = createMediaPlayer({
  showToast,
  onFinish() {
    showToast('🎉 Video finished! +100 coins!');
    S.coins += 100;
    save();
    renderAll();
  },
});

function getToday() {
  return new Date().toDateString();
}

function initQuests() {
  if (ensureDailyQuests(S, getToday())) save();
}

function questProgress(id, amt = 1) {
  if (advanceQuest(S, id, amt, getToday())) save();
}

function unlockAchievement(n) {
  if (!ACHIEVEMENTS.includes(n)) {
    ACHIEVEMENTS.push(n);
    save();
    showToast(n);
    renderAchievements();
    renderCompletion();
  }
}

/* ---------- Completion & Gems ---------- */
function exchangeGems() {
  if (antiSpam(_lastGemExchange, 1000)) {
    showToast('Wait a sec!');
    return;
  }
  _lastGemExchange = Date.now();
  if (TD.gems < 10) {
    showToast('Need 10 Gems!');
    return;
  }
  TD.gems -= 10;
  const amt = 1000 * completionCoinMult(S, ownedShaders, ACHIEVEMENTS);
  S.coins += amt;
  save();
  playDing();
  fireConfetti();
  showToast(`Exchanged 10 Gems → +${amt.toLocaleString()} coins!`);
  renderAll();
  tdRender();
}

function renderCompletion() {
  const c = getCompletion(S, ownedShaders, ACHIEVEMENTS);
  const cm = completionMult(S, ownedShaders, ACHIEVEMENTS);
  const ccm = completionCoinMult(S, ownedShaders, ACHIEVEMENTS);
  const el = document.getElementById('sCompletion');
  if (el) el.innerText = c.pct + '%';
  const ge = document.getElementById('sGems');
  if (ge) ge.innerText = TD.gems;
  const bar = document.getElementById('completionBar');
  if (bar) {
    bar.innerHTML = `<div style="background:#0008;border-radius:10px;padding:6px;font-size:12px">Completion: ${c.pct}% — ${c.shaders}/6 Shaders | ${c.prestigeCount}/5 Prestige | ${c.ach}/12 Ach | ${c.cities}/6 Cities</div><div class="bar" style="margin-top:4px"><div style="width:${c.pct}%"></div></div>`;
  }
  const bt = document.getElementById('bonusText');
  if (bt) bt.innerText = `${c.pct}% Complete — Views x${cm} | Coins x${ccm}`;
  const ab = document.getElementById('achBonusText');
  if (ab) ab.innerText = `${c.pct}% Complete — ${c.shaders}/6 | ${c.prestigeCount}/5 | ${c.ach}/12 | ${c.cities}/6`;
  const gt = document.getElementById('gemText');
  if (gt) gt.innerText = `You have ${TD.gems} Gems — 10 Gems = +${(1000 * ccm).toLocaleString()} coins!`;
}

function claimCompletionBonus() {
  const res = claimCompletionBonuses(S, ownedShaders, ACHIEVEMENTS);
  if (res.mega100) fireConfetti(500);
  if (res.gained > 0) {
    save();
    renderAll();
    renderCompletion();
    showToast('BONUS! ' + res.msgs.join(' | ') + ' = +' + res.gained.toLocaleString() + ' coins!');
    playDing();
    return;
  }
  showToast(`${res.completion.pct}% complete — Need more!`);
  renderCompletion();
}

/* ---------- Navigation ---------- */
function showScreen(id, btn) {
  document.querySelectorAll('.screen').forEach((s) => s.classList.remove('active'));
  const el = document.getElementById(id);
  if (el) el.classList.add('active');
  document.querySelectorAll('.nav button').forEach((b) => b.classList.remove('on'));
  if (btn) btn.classList.add('on');
  if (id === 'quests') renderQuests();
  if (id === 'pet') renderPet();
  if (id === 'minigames') renderMinigames();
  if (id === 'prestigeShop') renderPrestigeShop();
  if (id === 'worldmap') renderWorldMap();
  if (id === 'shop') renderShop();
  if (id === 'profile') renderProfile();
  if (id === 'inbox') renderInbox();
  if (id === 'prestige') renderPrestige();
  if (id === 'video') renderVideoTypes();
  if (id === 'music') renderMusicTypes();
  if (id === 'battle') renderBattle();
  if (id === 'towerdefense') tdRender();
  if (id === 'shaders') renderShaderShop();
  if (id === 'achievements') renderAchievements();
  if (id === 'breadshop') renderBreadShop();
  if (id === 'breadleaderboard') renderBreadLeaderboard();
  if (id === 'rivalshops') renderRivalShops();
  if (id === 'home') renderHomeLeaderboard();
  window.scrollTo(0, 0);
}

/* ---------- Videos, Music, Battle, Recording ---------- */
function renderVideoTypes() {
  const e = document.getElementById('vTypes');
  if (!e) return;
  e.innerHTML = VIDEO_TYPES.map(
    (t, i) => `<button class="${i % 2 ? 'pink' : 'yellow'}" onclick="selectVideo(${i})">${t.n} — ${fmt(t.base)} base</button>`,
  ).join('');
  _vSel = 0;
}

function selectVideo(i) {
  _vSel = i;
  const p = document.getElementById('vPreview');
  if (p) {
    const est =
      VIDEO_TYPES[i].base *
      leagueMult(S) *
      cityMult(S) *
      petMult(S) *
      prestigeMult(S) *
      shopMult(S) *
      completionMult(S, ownedShaders, ACHIEVEMENTS) *
      (S.recorded ? 1.5 : 1) *
      (S.prestigeItems?.goldenMic ? 2 : 1);
    p.innerText = `Selected: ${VIDEO_TYPES[i].n} — Est: ${fmt(est)}`;
  }
}

function makeVideo() {
  const t = VIDEO_TYPES[_vSel || 0];
  const rawTitle = document.getElementById('vTitle')?.value || '';
  const res = uploadVideoAction(
    S,
    t,
    rawTitle,
    ownedShaders,
    ACHIEVEMENTS,
    Math.random,
    new Date().toLocaleTimeString(),
  );
  questProgress('post3');
  save();
  fireConfetti();
  playDing();
  showToast(`"${res.title}" — ${fmt(res.views)} views!`);
  unlockAchievement('First Video!');
  if (S.subs >= 100) unlockAchievement('100 Subs!');
  if (S.views >= 1000000) unlockAchievement('1M Views!');
  renderAll();
}

function renderMyVideos() {
  const e = document.getElementById('myVideos');
  if (!e) return;
  e.innerHTML = S.videos.length
    ? S.videos
        .map(
          (v, i) =>
            `<div style="background:#f5f5f5;border-radius:10px;padding:8px;margin:4px 0"><b>${String(v.title || 'Video').slice(0, 30)}</b> — ${fmt(v.views)} views<br><button class="yellow" onclick="watchVideo(${i})">▶️ WATCH VIDEO!</button> <button class="pink" onclick="playSongForVideo(${i})">🎵 PLAY SONG!</button></div>`,
        )
        .join('')
    : 'No videos yet! Make one!';
}

function renderMusicTypes() {
  const e = document.getElementById('mTypes');
  if (!e) return;
  e.innerHTML = MUSIC_TYPES.map(
    (t, i) => `<button class="pink" onclick="selectMusic(${i})">${t.n} — ${fmt(t.base)} base</button>`,
  ).join('');
  _mSel = 0;
}

function selectMusic(i) {
  _mSel = i;
  showToast('Selected: ' + MUSIC_TYPES[i].n);
}

function makeSong() {
  const t = MUSIC_TYPES[_mSel || 0];
  const rawTitle = document.getElementById('mTitle')?.value || '';
  const res = releaseSongAction(S, t, rawTitle, ownedShaders, ACHIEVEMENTS);
  questProgress('music1');
  save();
  fireConfetti();
  playDing();
  showToast(`"${res.title}" — +${fmt(res.fans)} fans!`);
  renderAll();
  renderCharts();
}

function renderCharts() {
  const e = document.getElementById('charts');
  if (!e) return;
  e.innerHTML = S.songs.length
    ? S.songs
        .slice(0, 5)
        .map(
          (s, i) =>
            `<div style="background:#f5f5f5;border-radius:10px;padding:8px;margin:4px 0">#${i + 1} ${String(s.title || 'Song').slice(0, 30)} — ${fmt(s.fans)} fans<br><button class="pink" onclick="playSong(${i})">▶️ LISTEN! 🎵</button></div>`,
        )
        .join('')
    : 'No songs yet!';
}

function renderBattle() {
  _opp = Math.max(10, Math.floor(S.subs * 0.8 + Math.random() * S.subs * 0.4 + 10));
  const e = document.getElementById('battleInfo');
  if (e) e.innerHTML = `You: <b>${fmt(S.subs)} subs</b> | Opp: <b>${fmt(_opp)} subs</b>`;
}

function startBattle() {
  if (antiSpam(_lastBattle, 1000)) {
    showToast('Wait 1 sec!');
    return;
  }
  _lastBattle = Date.now();
  const res = resolveBattleAction(S, _opp, ownedShaders, ACHIEVEMENTS);
  if (res.won) {
    questProgress('battle1');
    save();
    fireConfetti(150);
    showToast(`WON! +${fmt(res.gained)} subs!`);
  } else if (res.savedByPrestige) {
    showToast('NEVER LOSE saved you!');
  } else {
    save();
    showToast(`Lost! -${fmt(res.lost)} subs!`);
  }
  renderAll();
  renderBattle();
}

function recordVoice() {
  S.recorded = true;
  save();
  showToast('Recorded! Next video +50%!');
  const e = document.getElementById('recordStatus');
  if (e) e.innerText = 'Ready! Next video +50%!';
}

/* ---------- Quests & Pet ---------- */
function renderQuests() {
  initQuests();
  const el = document.getElementById('questsScreen');
  if (!el) return;
  let html = '<h2>Daily Quests</h2>';
  QUESTS.forEach((q) => {
    const p = S.quests[q.id] || 0;
    const done = p >= q.target;
    const cl = S.questsClaimed[q.id];
    html += `<div style="background:#f5f5f5;border-radius:10px;padding:10px;margin:6px 0"><b>${q.text}</b> — ${p}/${q.target} ${done ? 'DONE' : ''}<br>Reward: +${q.reward} coins ${done && !cl ? `<button class="green" onclick="claimQuest('${q.id}')">CLAIM!</button>` : cl ? 'Claimed!' : ''}</div>`;
  });
  if (QUESTS.every((q) => S.questsClaimed[q.id])) {
    html += '<button class="gold" onclick="openChest()">OPEN MYSTERY CHEST!</button>';
  }
  el.innerHTML = html;
}

function claimQuest(id) {
  const res = claimQuestAction(S, id);
  if (!res.claimed) return;
  save();
  playDing();
  showToast(`Quest! +${res.reward} coins!`);
  renderAll();
  renderQuests();
}

function openChest() {
  const pr = [5000, 10000, 20000][Math.floor(Math.random() * 3)];
  S.coins += pr;
  S.questsClaimed = {};
  save();
  fireConfetti(300);
  showToast(`CHEST: +${pr} coins!`);
  renderQuests();
}

function handlePetLevelUp() {
  const res = checkPetLevel(S);
  if (res.leveled) {
    fireConfetti();
    showToast(`${S.pet.name} Lv.${res.level}!`);
    if (res.level >= 10) unlockAchievement('Pet Lv.10!');
  }
}

function feedPet() {
  if (_petBusy) return;
  _petBusy = true;
  setTimeout(() => {
    _petBusy = false;
  }, 500);
  if (S.coins < 100) {
    showToast('Need 100 coins!');
    return;
  }
  S.coins -= 100;
  S.pet.hunger = Math.max(0, Math.min(100, (S.pet.hunger || 0) + 30));
  S.pet.happiness = Math.max(0, Math.min(100, (S.pet.happiness || 0) + 20));
  S.pet.xp += 20;
  handlePetLevelUp();
  save();
  playDing();
  showToast(`Fed ${S.pet.name}!`);
  renderAll();
  renderPet();
}

function playWithPet() {
  if (_petBusy) return;
  _petBusy = true;
  setTimeout(() => {
    _petBusy = false;
  }, 500);
  S.pet.happiness = Math.max(0, Math.min(100, (S.pet.happiness || 0) + 25));
  S.pet.hunger = Math.max(0, Math.min(100, (S.pet.hunger || 0) - 2));
  S.pet.xp += 15;
  handlePetLevelUp();
  save();
  showToast(`Played with ${S.pet.name}!`);
  renderAll();
  renderPet();
}

function renderPet() {
  const el = document.getElementById('petScreen');
  if (!el) return;
  const p = S.pet;
  el.innerHTML = `<h2>${p.name} — Lv.${p.level}</h2><div style="font-size:80px;text-align:center">🐦</div><p>Hunger: ${Math.floor(p.hunger)}% | Happiness: ${Math.floor(p.happiness)}% | XP: ${p.xp}/${p.level * 100}</p><div class="bar"><div style="width:${Math.min(100, (p.xp / (p.level * 100)) * 100)}%"></div></div><button class="green" onclick="feedPet()">FEED (100 coins)</button><button class="pink" onclick="playWithPet()">PLAY (Free!)</button><button class="purple" onclick="renamePet()">RENAME</button>`;
}

function renamePet() {
  const n = prompt('Name your pet!', S.pet.name);
  if (n && n.trim()) {
    S.pet.name = n.trim().slice(0, 20);
    save();
    renderPet();
  }
}

/* ---------- Prestige Shop, World Map, Shop, Inbox, Profile ---------- */
function renderPrestigeShop() {
  const el = document.getElementById('prestigeShopScreen');
  if (!el) return;
  let html = `<h2>Prestige Shop</h2><p>You have <b>${S.prestige} Stars</b></p>`;
  PRESTIGE_ITEMS.forEach((it) => {
    const ow = S.prestigeItems?.[it.id];
    html += `<div style="background:#f5f5f5;border-radius:10px;padding:10px;margin:6px 0"><b>${it.name}</b><br><small>${it.desc}</small><br>Cost: ${it.cost} Stars ${ow ? 'OWNED!' : `<button class="gold" onclick="buyPrestige('${it.id}',${it.cost})">BUY!</button>`}</div>`;
  });
  el.innerHTML = html;
}

function buyPrestige(id, cost) {
  if ((S.prestige || 0) < cost) {
    showToast('Not enough Stars!');
    return;
  }
  if (S.prestigeItems?.[id]) return;
  S.prestige -= cost;
  S.prestigeItems[id] = true;
  save();
  playDing();
  showToast(`Bought ${id}!`);
  renderAll();
  renderPrestigeShop();
  renderCompletion();
}

function spawnBread() {
  if (_breadActive) return;
  _breadActive = true;
  const dia = Math.random() < 0.15;
  const rw = dia ? 50000 : 10000;
  const el = document.getElementById('breadBanner');
  if (!el) {
    _breadActive = false;
    return;
  }
  el.innerHTML = `<div onclick="tapBread(${rw},${dia})" class="wiggle" style="background:${dia ? '#00ccff' : '#ffd700'};border-radius:14px;padding:14px;text-align:center;cursor:pointer;font-weight:bold;font-size:20px">${dia ? 'DIAMOND BREAD! TAP! +50,000!' : 'GOLDEN BREAD! TAP! +10,000!'} 10s!</div>`;
  setTimeout(() => {
    if (el.innerHTML.includes('TAP')) el.innerHTML = '';
    _breadActive = false;
  }, 10000);
}

function tapBread(rw, dia) {
  if (!_breadActive) return;
  S.coins += rw;
  questProgress('bread1');
  save();
  playDing();
  fireConfetti(dia ? 300 : 100);
  showToast(`${dia ? 'DIAMOND' : 'GOLDEN'} BREAD! +${rw} coins!`);
  const el = document.getElementById('breadBanner');
  if (el) el.innerHTML = '';
  _breadActive = false;
  renderAll();
}

function renderWorldMap() {
  const el = document.getElementById('worldmapScreen');
  if (!el) return;
  let html = `<h2>World Map</h2><p>Current: <b>${S.city}</b> x${cityMult(S)} views!</p>`;
  CITIES.forEach((c) => {
    const un = S.subs >= c.unlock;
    const here = S.city === c.name;
    html += `<div style="background:${here ? '#fff3cd' : '#f5f5f5'};border-radius:10px;padding:10px;margin:6px 0"><b>${c.name}</b> ${here ? 'YOU ARE HERE!' : ''}<br>${un ? (here ? 'Current' : `<button class="blue" onclick="travelTo('${c.name}')">TRAVEL!</button>`) : `Need ${fmt(c.unlock)} subs!`}</div>`;
  });
  el.innerHTML = html;
}

function travelTo(city) {
  const c = CITIES.find((x) => x.name === city);
  if (!c || S.subs < c.unlock) return;
  S.city = city;
  if (!S.visitedCities.includes(city)) S.visitedCities.push(city);
  save();
  playDing();
  fireConfetti();
  showToast(`Traveled to ${city}!`);
  if (city === 'Moon Base') unlockAchievement('Moon Base!');
  renderAll();
  renderWorldMap();
  renderCompletion();
}

function renderShop() {
  const el = document.getElementById('shopScreen');
  if (!el) return;
  const micCost = 500 * (1 + (S.shop.mic || 0));
  const camCost = 1000 * (1 + (S.shop.camera || 0));
  el.innerHTML = `<h2>Shop</h2><p>Mic Lv.${S.shop.mic || 0} Cost: ${fmt(micCost)} <button class="blue" onclick="buyShop('mic',${micCost})">BUY MIC</button></p><p>Camera Lv.${S.shop.camera || 0} Cost: ${fmt(camCost)} <button class="pink" onclick="buyShop('camera',${camCost})">BUY CAMERA</button></p>`;
}

function buyShop(t, c) {
  if (S.coins < c) {
    showToast('Not enough coins!');
    return;
  }
  S.coins -= c;
  S.shop[t] = (S.shop[t] || 0) + 1;
  save();
  playDing();
  showToast(`Bought ${t}!`);
  renderAll();
  renderShop();
}

function renderInbox() {
  const mc = document.getElementById('mailCount');
  if (mc) mc.innerText = fmt(S.mail);
  const ml = document.getElementById('mailLog');
  if (ml) ml.innerHTML = S.mail > 0 ? `<p>You have ${fmt(S.mail)} mail!</p>` : '<p>No mail yet!</p>';
  const btn = document.getElementById('mailBtn');
  if (btn) {
    btn.disabled = S.mail <= 0;
    btn.style.opacity = S.mail <= 0 ? 0.5 : 1;
  }
}

function openMail() {
  if (_mailBusy) return;
  _mailBusy = true;
  setTimeout(() => {
    _mailBusy = false;
  }, 500);
  if (S.mail <= 0) {
    showToast('No mail!');
    return;
  }
  const op = S.mail;
  const c =
    op * 10 * (S.prestigeItems?.doubleCoins ? 2 : 1) * completionCoinMult(S, ownedShaders, ACHIEVEMENTS);
  S.coins += c;
  questProgress('mail5', op);
  S.mail = 0;
  save();
  playDing();
  fireConfetti();
  showToast(`Opened ${fmt(op)} mail! +${fmt(c)} coins!`);
  renderAll();
  renderInbox();
}

function getBreadRankText() {
  return '#' + getBreadLeaderboard(BREAD, S, RIVALS).rank;
}

function renderProfile() {
  const el = document.getElementById('profileInfo');
  if (el) {
    el.innerHTML = `<p><b>Channel:</b> ${String(S.channel || 'Pigeon Star').slice(0, 30)}</p><p>${fmt(S.subs)} subs | ${fmt(S.views)} views | ${fmt(S.coins)} coins | ${TD.gems} Gems</p><p>${leagueFor(S.subs).name} | Pet: ${S.pet.name} Lv.${S.pet.level}</p><div class="profileStats"><span class="pill">📍 City: ${S.city}</span><span class="pill">💎 Gems: ${TD.gems}</span><span class="pill">🎁 Completion: ${getCompletion(S, ownedShaders, ACHIEVEMENTS).pct}%</span><span class="pill">🍞 Bread rank: ${getBreadRankText()}</span></div>`;
  }
  const cn = document.getElementById('channelName');
  if (cn) cn.value = S.channel;
}

function saveName() {
  const v = (document.getElementById('channelName')?.value || '').trim();
  S.channel = v ? v.slice(0, 30) : 'Pigeon Star';
  save();
  showToast('Saved!');
  renderAll();
  renderBreadLeaderboard();
}

function renderPrestige() {
  const el = document.getElementById('prestigeInfo');
  if (!el) return;
  const can = S.subs >= 1e9;
  el.innerHTML = `Subs: <b>${fmt(S.subs)}</b> / 1B needed<br>Stars: <b>${S.prestige}</b><br>${can ? 'YOU CAN PRESTIGE!' : 'Need 1B subs!'}`;
}

function doPrestige() {
  if (S.subs < 1e9) {
    showToast('Need 1B subs!');
    return;
  }
  hideNextWavePopup();
  if (TD.interval) {
    clearInterval(TD.interval);
    TD.interval = null;
  }
  const res = performPrestigeAction(S, TD);
  if (res.prestiged) {
    S = res.nextState;
    _lastAutoVideo = Date.now();
    save();
    fireConfetti(400);
    showToast(`PRESTIGED! ${S.prestige} Stars!`);
    unlockAchievement('Prestige 1!');
    renderAll();
    renderCompletion();
  }
}

function resetGame() {
  if (confirm('Reset EVERYTHING?')) {
    localStorage.clear();
    location.reload();
  }
}

function renderFeed() {
  const el = document.getElementById('feed');
  if (!el) return;
  const all = [
    ...S.videos.map(
      (v, i) =>
        `<b>${String(v.title || 'Video').slice(0, 30)}</b> — ${fmt(v.views)} views <button class="yellow" onclick="watchVideo(${i})" style="padding:6px">▶️ WATCH!</button>`,
    ),
    ...S.songs.map(
      (s, i) =>
        `<b>${String(s.title || 'Song').slice(0, 30)}</b> — +${fmt(s.fans)} <button class="pink" onclick="playSong(${i})" style="padding:6px">🎵 LISTEN!</button>`,
    ),
  ];
  el.innerHTML = all.length ? all.slice(0, 8).join('<hr>') : 'No posts yet! Make a video + song!';
}

function renderAll() {
  clampSave(S);
  const set = (id, val) => {
    const e = document.getElementById(id);
    if (e) e.innerText = val;
  };
  set('sCoins', fmt(S.coins));
  set('sSubs', fmt(S.subs));
  set('sViews', fmt(S.views));
  set('sPrestige', S.prestige);
  const lg = leagueFor(S.subs);
  set('sLeague', leagueShort(lg.name));
  set('sCity', S.city);
  const xt = document.getElementById('xpText');
  if (xt) xt.innerText = `${lg.name} — Next: ${lg.next === 'MAX!' ? 'MAX!' : fmt(lg.next) + ' subs'}`;
  const xb = document.getElementById('xpBar');
  if (xb) xb.style.width = Math.min(100, (S.subs / (typeof lg.next === 'number' ? lg.next : 1)) * 100) + '%';
  set('tdLivesTop', TD.lives);
  set('tdWaveTop', TD.wave);
  set('sBreadRank', getBreadRankText());
  if (lg.name.includes('BEYOND')) unlockAchievement('BEYOND INFINITY!');
  renderMyVideos();
  renderCharts();
  renderInbox();
  renderProfile();
  renderFeed();
  renderCompletion();
  renderHomeLeaderboard();
}

function freeCoins() {
  if (antiSpam(_lastFreeCoins, 10000)) {
    showToast('Wait for FREE coins!');
    return;
  }
  _lastFreeCoins = Date.now();
  S.coins += 1000;
  save();
  renderAll();
  showToast('+1000 FREE coins!');
  playDing();
}

function renderAchievements() {
  const el = document.getElementById('achList');
  if (!el) return;
  el.innerHTML = ACHIEVEMENTS_LIST.map(
    (a) =>
      `<div style="background:${ACHIEVEMENTS.includes(a) ? '#d4edda' : '#f5f5f5'};border-radius:10px;padding:8px;margin:4px 0">${ACHIEVEMENTS.includes(a) ? 'DONE' : 'LOCKED'} ${a}</div>`,
  ).join('');
}

/* ---------- Shaders ---------- */
function setShaderClass(css) {
  document.body.classList.remove(
    'shader-neon',
    'shader-rainbow',
    'shader-fire',
    'shader-ice',
    'shader-gold',
    'shader-dark',
  );
  if (css) document.body.classList.add('shader-' + css);
}

function applyShader(id) {
  if (id === 'none') {
    activeShader = 'none';
    setShaderClass(null);
    save();
    renderShaderShop();
    return;
  }
  if (!ownedShaders.includes(id)) {
    showToast('Buy for 500 first!');
    return;
  }
  activeShader = id;
  setShaderClass(SHADERS[id].css);
  save();
  renderShaderShop();
  showToast(`${SHADERS[id].name} applied!`);
}

function buyShader(id) {
  const s = SHADERS[id];
  if (ownedShaders.includes(id)) {
    applyShader(id);
    return;
  }
  if (S.coins < 500) {
    showToast('Need 500 coins!');
    return;
  }
  S.coins -= 500;
  ownedShaders.push(id);
  activeShader = id;
  save();
  applyShader(id);
  renderShaderShop();
  renderAll();
  showToast(`${s.name} UNLOCKED!`);
  playDing();
  unlockAchievement('Shader Owner!');
}

function renderShaderShop() {
  const list = document.getElementById('shaderList');
  if (!list) return;
  const sc = document.getElementById('shaderCoins');
  if (sc) sc.innerText = fmt(S.coins);
  const oc = document.getElementById('shaderOwnedCount');
  if (oc) oc.innerText = ownedShaders.length;
  list.innerHTML = '';
  Object.keys(SHADERS).forEach((id) => {
    const s = SHADERS[id];
    const ow = ownedShaders.includes(id);
    const ac = activeShader === id;
    const d = document.createElement('div');
    d.className = 'shader-card ' + s.card;
    d.innerHTML = `<div><div style="font-size:22px">${s.emoji}</div><b>${s.label}</b><div style="font-size:11px">${s.desc}</div></div><div><span class="price">${ow ? 'OWNED' : s.price + ' COINS'}</span><br><button onclick="${ow ? `applyShader('${id}')` : `buyShader('${id}')`}" style="background:${ow ? '#00cc00' : '#FFD700'};color:${ow ? '#fff' : '#000'};margin-top:6px;padding:8px">${ow ? (ac ? 'ACTIVE!' : 'USE!') : 'BUY — 500'}</button></div>`;
    list.appendChild(d);
  });
  const nb = document.createElement('button');
  nb.innerText = 'No Shader (Normal)';
  nb.style.gridColumn = '1/3';
  nb.onclick = () => applyShader('none');
  list.appendChild(nb);
}

/* ---------- Tower Defense ---------- */
let _measCtx = null;
let _faceW = 0;
let _faceCache = {};
function textW(t, px) {
  if (!_measCtx) _measCtx = document.createElement('canvas').getContext('2d');
  _measCtx.font = '900 ' + px + 'px Arial, sans-serif';
  return _measCtx.measureText(t).width;
}
function towerFace(info, lim) {
  if (_faceW !== lim) {
    _faceW = lim;
    _faceCache = {};
  }
  if (_faceCache[info.emoji]) return _faceCache[info.emoji];
  const t = info.emoji;
  let out;
  if (textW(t, 10) <= lim) out = `<div class="td-tname" style="font-size:10px">${t}</div>`;
  else if (textW(t, 9) <= lim) out = `<div class="td-tname" style="font-size:9px">${t}</div>`;
  else {
    const h = Math.ceil(t.length / 2);
    out = `<div class="td-tname" style="font-size:10px">${t.slice(0, h)}<br>${t.slice(h)}</div>`;
  }
  return (_faceCache[info.emoji] = out);
}

function tdRenderTowerBtns() {
  const c = document.getElementById('tdTowerBtns');
  if (!c) return;
  c.innerHTML = '';
  Object.keys(TD_TOWERS).forEach((k) => {
    const t = TD_TOWERS[k];
    const b = document.createElement('button');
    b.innerHTML = `${t.emoji} ${t.name}<br><small>${t.cost.toLocaleString()} | ${t.dmg} dmg</small>`;
    b.style.background = t.color;
    b.onclick = () => {
      TD.selected = k;
      const s = document.getElementById('tdSelected');
      if (s) s.innerText = t.name;
      showToast('Selected ' + t.name);
    };
    c.appendChild(b);
  });
}

function tdPlaceTower(i) {
  if (_tdBusy) return;
  _tdBusy = true;
  setTimeout(() => {
    _tdBusy = false;
  }, 150);
  const res = placeOrUpgradeTower(TD, S, i);
  if (res.message) showToast(res.message);
  if (res.ok) {
    save();
    tdRender();
    renderAll();
  }
}

function tdRender() {
  const g = document.getElementById('tdGrid');
  if (!g) return;
  const savedEnemies = TD.enemies.slice();
  g.innerHTML = '';
  const cellLim = g.clientWidth > 60 ? Math.floor((g.clientWidth - 8 - 12) / 7) - 3 : 34;
  for (let i = 0; i < 49; i++) {
    const b = document.createElement('button');
    const isPath = TD.path.includes(i);
    const e = savedEnemies.find((x) => x.pos === i && x.step >= 0 && x.step < TD.path.length);
    if (TD.towers[i]) {
      const info = TD_TOWERS[TD.towers[i].type];
      if (!info) {
        b.className = 'td-grass';
        g.appendChild(b);
        continue;
      }
      b.innerHTML = towerFace(info, cellLim) + `<div class="td-lvl">Lv.${TD.towers[i].level}</div>`;
      b.className = 'td-tower';
      b.style.background = info.color;
    } else if (e) {
      if (e.isPigeon) {
        b.innerHTML = '<div class="td-tname" style="font-size:9px">PIGEON<br>BOSS</div>';
        b.className = 'td-path td-pigeon';
      } else if (e.isBoss) {
        b.innerText = 'BOSS';
        b.className = 'td-path td-boss';
      } else {
        b.innerText = 'ENEMY';
        b.className = 'td-path';
      }
    } else if (isPath) {
      b.className = 'td-path';
    } else {
      b.innerText = 'GRASS';
      b.className = 'td-grass';
    }
    b.onclick = () => tdPlaceTower(i);
    g.appendChild(b);
  }
  const set = (id, v) => {
    const e = document.getElementById(id);
    if (e) e.innerText = v;
  };
  set('tdLives', TD.lives);
  set('tdWave', TD.wave);
  set('tdKills', TD.kills);
  set('tdGems', TD.gems);
  const mi = document.getElementById('tdMoneyInfo');
  if (mi) mi.innerText = `Wave ${TD.wave} bonus: ${tdWaveClearBonus(TD.wave).toLocaleString()} | Max: 50,000`;
  const gw = document.getElementById('goWaveBtn');
  if (gw) {
    const canGo = !TD.playing && !_waveBusy;
    gw.disabled = !canGo;
    gw.style.opacity = canGo ? 1 : 0.5;
    gw.innerText = TD.playing ? 'WAVE RUNNING...' : 'GO WAVE!';
  }
  const nw2 = document.getElementById('nextWaveBtn2');
  if (nw2) {
    nw2.style.display = !TD.playing ? 'block' : 'none';
    nw2.innerText = `▶️ NEXT WAVE ${TD.wave}!`;
  }
  renderAll();
}

function tdStartRain() {
  if (TD.raining) return;
  TD.raining = true;
  showToast('RAIN!');
  tdRender();
  setTimeout(() => {
    TD.raining = false;
    tdRender();
  }, 5000);
}

function toggleRain() {
  TD.raining = !TD.raining;
  tdRender();
  showToast(TD.raining ? 'Rain ON!' : 'Rain OFF!');
}

function tdDropBossChest(isPigeon) {
  _chestOpen = false;
  let amt = isPigeon ? 100000 : 20000;
  if (S.prestigeItems?.doubleCoins) amt *= 2;
  amt *= completionCoinMult(S, ownedShaders, ACHIEVEMENTS);
  const c = document.createElement('div');
  c.style.cssText =
    'position:fixed;top:50%;left:50%;transform:translate(-50%,-50%);background:#FFD700;color:#000;font-size:22px;font-weight:900;text-align:center;padding:25px;border-radius:20px;border:5px solid #8B4513;box-shadow:0 0 50px #FFD700;z-index:999;cursor:pointer';
  c.innerHTML = `BOSS CHEST!<br><span style="font-size:16px">+${amt.toLocaleString()} coins!</span><br><span style="font-size:13px">TAP TO OPEN!</span>`;
  c.onclick = () => {
    if (_chestOpen) return;
    _chestOpen = true;
    S.coins += amt;
    save();
    renderAll();
    showToast('+' + amt.toLocaleString() + ' from chest!');
    playDing();
    c.remove();
  };
  document.body.appendChild(c);
  setTimeout(() => {
    if (document.body.contains(c)) c.click();
  }, 5000);
}

function showPigeonPopup() {
  const p = document.createElement('div');
  p.style.cssText =
    'position:fixed;top:30%;left:50%;transform:translate(-50%,-50%);background:#FFD700;color:#000;font-size:28px;font-weight:900;text-align:center;padding:25px;border-radius:20px;border:5px solid #000;z-index:999';
  p.innerHTML = 'PIGEON BOSS!!!<br><span style="font-size:18px">MEGA PIGEON KING!<br>WAVE 750!</span>';
  document.body.appendChild(p);
  setTimeout(() => p.remove(), 3000);
}

function showNextWavePopup(clearedWave, bonus) {
  const pop = document.getElementById('nextWavePopup');
  if (!pop) return;
  _nextPopupShown = true;
  document.getElementById('nextWaveNum').innerText = clearedWave;
  document.getElementById('nextWaveBtnNum').innerText = TD.wave;
  document.getElementById('nextWaveReward').innerText = `+${bonus.toLocaleString()} coins! Ready for Wave ${TD.wave}?`;
  pop.style.display = 'block';
  pop.classList.remove('show', 'hide');
  void pop.offsetWidth;
  pop.classList.add('show');
  if (navigator.vibrate) navigator.vibrate([100, 50, 100]);
  showToast(`WAVE ${clearedWave} CLEARED! Tap NEXT WAVE!`);
  if (_nextPopupTimer) clearTimeout(_nextPopupTimer);
  _nextPopupTimer = setTimeout(() => {
    hideNextWavePopup();
  }, 10000);
}

function hideNextWavePopup() {
  const pop = document.getElementById('nextWavePopup');
  if (!pop) return;
  pop.classList.add('hide');
  pop.classList.remove('show');
  _nextPopupShown = false;
  setTimeout(() => {
    if (!_nextPopupShown) pop.style.display = 'none';
  }, 500);
  tdRender();
}

function nextWaveGo() {
  const pop = document.getElementById('nextWavePopup');
  if (pop) {
    pop.classList.add('hide');
    pop.classList.remove('show');
    setTimeout(() => {
      pop.style.display = 'none';
    }, 450);
  }
  _nextPopupShown = false;
  if (_nextPopupTimer) {
    clearTimeout(_nextPopupTimer);
    _nextPopupTimer = null;
  }
  tdStartWave();
}

function forceNextWave() {
  if (TD.interval) {
    clearInterval(TD.interval);
    TD.interval = null;
  }
  TD.playing = false;
  TD.enemies = [];
  TD.raining = false;
  hideNextWavePopup();
  showToast('Force fixed! Starting Wave ' + TD.wave);
  setTimeout(() => tdStartWave(), 300);
}

function tdStartWave() {
  if (TD.interval) {
    clearInterval(TD.interval);
    TD.interval = null;
  }
  if (TD.playing || _waveBusy) return;
  _waveBusy = true;
  setTimeout(() => {
    _waveBusy = false;
  }, 800);
  hideNextWavePopup();
  TD.playing = true;
  const waveInfo = createWaveEnemies(TD.wave, TD.path);
  TD.enemies = waveInfo.enemies;
  if (waveInfo.isBoss) tdStartRain();
  if (waveInfo.isPigeon) showPigeonPopup();
  const bi = document.getElementById('tdBossInfo');
  if (bi) bi.innerText = waveInfo.isPigeon ? 'PIGEON BOSS! 500x HP!' : waveInfo.isBoss ? 'BOSS WAVE! 10x HP!' : '';
  TD.interval = setInterval(tdTick, 600);
  tdRender();
}

function tdTick() {
  if (!TD.playing) return;
  const coinMult = completionCoinMult(S, ownedShaders, ACHIEVEMENTS);
  const res = stepTowerDefense(TD, S, coinMult);

  res.bossChests.forEach((isPigeon) => tdDropBossChest(isPigeon));
  if (res.pigeonDefeated) showToast('PIGEON DEFEATED! +100,000 chest +10 gems!');
  res.achievements.forEach((a) => unlockAchievement(a));

  if (res.gameOver) {
    if (TD.interval) clearInterval(TD.interval);
    TD.interval = null;
    showToast('GAME OVER! Wave ' + res.gameOverWave);
    save();
    hideNextWavePopup();
    tdRender();
    return;
  }

  if (res.waveCleared) {
    if (TD.interval) clearInterval(TD.interval);
    TD.interval = null;
    const m = document.getElementById('tdMsg');
    if (m) m.innerText = `WAVE ${res.clearedWave} CLEARED! +${res.bonus.toLocaleString()} coins!`;
    save();
    showNextWavePopup(res.clearedWave, res.bonus);
  }
  tdRender();
  renderAll();
}

/* ---------- Mini-Games ---------- */
function renderMinigames() {
  const fb = document.getElementById('flappyBest');
  if (fb) fb.innerText = _flappy.best;
  const cb = document.getElementById('catchBest');
  if (cb) cb.innerText = _catch.best;
  const rw = document.getElementById('raceWins');
  if (rw) rw.innerText = _race.wins;
  drawFlappyIdle();
  drawCatchIdle();
  drawRaceIdle();
  const ms = document.getElementById('minigamesScreen');
  if (ms) ms.innerHTML = `<h2>Mini-Games</h2><p>Best Flappy: ${S.minigameScore || 0}</p><p>Play below - real games!</p>`;
}

function drawFlappyIdle() {
  const c = document.getElementById('flappyCanvas');
  if (!c) return;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#87ceeb';
  ctx.fillRect(0, 0, 320, 280);
  ctx.fillStyle = '#2ecc71';
  ctx.fillRect(0, 250, 320, 30);
  ctx.font = '40px Arial';
  ctx.textAlign = 'center';
  ctx.fillText('🐦', 160, 150);
  ctx.font = '16px Arial';
  ctx.fillStyle = '#000';
  ctx.fillText('Tap START FLAPPY!', 160, 200);
}

function startFlappy() {
  if (_flappy.timer) clearInterval(_flappy.timer);
  Object.assign(_flappy, {
    playing: true,
    y: 140,
    vy: 0,
    pipes: [{ x: 320, gapY: 80 + Math.random() * 100 }],
    score: 0,
    timer: null,
  });
  const el = document.getElementById('flappyScore');
  if (el) el.innerText = '0';
  showToast('FLAPPY! Tap FLAP!');
  _flappy.timer = setInterval(flappyTick, 30);
}

function flap() {
  if (!_flappy.playing) return;
  _flappy.vy = -7;
}

function flappyTick() {
  if (!_flappy.playing) return;
  const c = document.getElementById('flappyCanvas');
  if (!c) return;
  const ctx = c.getContext('2d');
  const res = stepFlappy(_flappy);
  if (res.scored) {
    const el = document.getElementById('flappyScore');
    if (el) el.innerText = _flappy.score;
  }
  ctx.fillStyle = '#87ceeb';
  ctx.fillRect(0, 0, 320, 280);
  ctx.fillStyle = '#2ecc71';
  ctx.fillRect(0, 250, 320, 30);
  ctx.fillStyle = '#27ae60';
  _flappy.pipes.forEach((pipe) => {
    ctx.fillRect(pipe.x, 0, 40, pipe.gapY);
    ctx.fillRect(pipe.x, pipe.gapY + 70, 40, 280 - pipe.gapY - 70);
  });
  ctx.font = '36px Arial';
  ctx.textAlign = 'center';
  ctx.fillText('🐦', 50, _flappy.y);
  ctx.font = 'bold 20px Arial';
  ctx.fillStyle = '#fff';
  ctx.fillText('Score: ' + _flappy.score, 160, 30);
  if (res.gameOver) {
    clearInterval(_flappy.timer);
    const coins = _flappy.score * 10;
    S.coins += coins;
    if (_flappy.score > _flappy.best) {
      _flappy.best = _flappy.score;
      localStorage.setItem('flappyBest', _flappy.best);
    }
    S.minigameScore = Math.max(S.minigameScore || 0, _flappy.score);
    save();
    renderAll();
    renderMinigames();
    showToast(`FLAPPY OVER! Score ${_flappy.score}! +${coins} coins!`);
    fireConfetti(80);
    ctx.font = 'bold 22px Arial';
    ctx.fillStyle = '#ff0000';
    ctx.fillText('GAME OVER!', 160, 140);
  }
}

function drawCatchIdle() {
  const c = document.getElementById('catchCanvas');
  if (!c) return;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#FFF3CD';
  ctx.fillRect(0, 0, 320, 280);
  ctx.font = '40px Arial';
  ctx.textAlign = 'center';
  ctx.fillText('🐦', 160, 240);
  ctx.fillText('🍞', 160, 80);
  ctx.font = '16px Arial';
  ctx.fillStyle = '#000';
  ctx.fillText('Tap START CATCH!', 160, 150);
}

function catchMove(dx) {
  if (!_catch.playing) return;
  _catch.x = Math.max(20, Math.min(300, _catch.x + dx));
}

function startCatch() {
  if (_catch.timer) clearInterval(_catch.timer);
  Object.assign(_catch, { playing: true, x: 160, breads: [], caught: 0, missed: 0, timer: null });
  document.getElementById('catchScore').innerText = '0';
  document.getElementById('catchMiss').innerText = '0';
  showToast('CATCH BREAD! Move!');
  _catch.timer = setInterval(catchTick, 40);
}

function catchTick() {
  if (!_catch.playing) return;
  const c = document.getElementById('catchCanvas');
  if (!c) return;
  const ctx = c.getContext('2d');
  const res = stepCatch(_catch);
  document.getElementById('catchScore').innerText = _catch.caught;
  document.getElementById('catchMiss').innerText = _catch.missed;
  ctx.fillStyle = '#FFF3CD';
  ctx.fillRect(0, 0, 320, 280);
  ctx.font = '28px Arial';
  ctx.textAlign = 'center';
  _catch.breads.forEach((b) => ctx.fillText('🍞', b.x, b.y));
  ctx.font = '40px Arial';
  ctx.fillText('🐦', _catch.x, 250);
  ctx.fillStyle = '#ffaa00';
  ctx.fillRect(_catch.x - 30, 260, 60, 5);
  if (res.gameOver) {
    clearInterval(_catch.timer);
    const coins = _catch.caught * 20;
    S.coins += coins;
    if (_catch.caught > _catch.best) {
      _catch.best = _catch.caught;
      localStorage.setItem('catchBest', _catch.best);
    }
    save();
    renderAll();
    renderMinigames();
    showToast(`CATCH OVER! Caught ${_catch.caught}! +${coins} coins!`);
    fireConfetti(80);
  }
}

function drawRaceIdle() {
  const c = document.getElementById('raceCanvas');
  if (!c) return;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#E8FFE8';
  ctx.fillRect(0, 0, 320, 180);
  ctx.font = '20px Arial';
  ctx.textAlign = 'left';
  ['🐦 Speedy', '🐤 Bubbles', '🦅 King', '🍞 Loafy'].forEach((n, i) => {
    ctx.fillText(n, 10, 30 + i * 35);
    ctx.fillText('🏁', 300, 30 + i * 35);
  });
}

function pickRacer(i) {
  _race.pick = i;
  const names = ['Speedy', 'Bubbles', 'King', 'Loafy'];
  document.getElementById('racePick').innerText = names[i] + '!';
  showToast('You picked ' + names[i] + '!');
}

function startRace() {
  if (_race.pick < 0) {
    showToast('Pick a pigeon first!');
    return;
  }
  if (_race.playing) return;
  let bet = parseInt(document.getElementById('raceBet').value || 100, 10);
  if (isNaN(bet) || bet < 10) bet = 10;
  bet = Math.min(bet, S.coins);
  if (S.coins < bet) {
    showToast('Not enough coins!');
    return;
  }
  S.coins -= bet;
  save();
  renderAll();
  _race.playing = true;
  _race.racers = [0, 0, 0, 0];
  _race.bet = bet;
  document.getElementById('raceStatus').innerText = 'RACING... GO!';
  if (_race.timer) clearInterval(_race.timer);
  _race.timer = setInterval(raceTick, 60);
}

function raceTick() {
  const c = document.getElementById('raceCanvas');
  if (!c) return;
  const ctx = c.getContext('2d');
  const { winner } = stepRace(_race);
  ctx.fillStyle = '#E8FFE8';
  ctx.fillRect(0, 0, 320, 180);
  ctx.font = '24px Arial';
  ctx.textAlign = 'left';
  const emojis = ['🐦', '🐤', '🦅', '🍞'];
  _race.racers.forEach((x, i) => {
    ctx.fillText(emojis[i], 10 + x, 30 + i * 35);
    ctx.fillText('🏁', 300, 30 + i * 35);
  });
  if (winner >= 0) {
    clearInterval(_race.timer);
    const names = ['Speedy', 'Bubbles', 'King', 'Loafy'];
    if (winner === _race.pick) {
      const win = _race.bet * 3;
      S.coins += win;
      _race.wins++;
      localStorage.setItem('raceWins', _race.wins);
      document.getElementById('raceStatus').innerText = `🏆 ${names[winner]} WON! YOU WIN +${win} coins!`;
      showToast(`RACE WIN! +${win} coins!`);
      fireConfetti(150);
    } else {
      document.getElementById('raceStatus').innerText = `${names[winner]} won! You lost ${_race.bet} coins.`;
      showToast(`${names[winner]} won!`);
    }
    save();
    renderAll();
    renderMinigames();
  }
}

document.addEventListener('keydown', (e) => {
  if (e.code === 'Space') {
    e.preventDefault();
    flap();
  }
  if (e.code === 'ArrowLeft') catchMove(-20);
  if (e.code === 'ArrowRight') catchMove(20);
});

document.addEventListener('click', (e) => {
  const fc = document.getElementById('flappyCanvas');
  if (fc && e.target === fc) flap();
  const cc = document.getElementById('catchCanvas');
  if (cc && e.target === cc) {
    const r = cc.getBoundingClientRect();
    _catch.x = ((e.clientX - r.left) / r.width) * 320;
  }
});

/* ---------- Media Player bindings ---------- */
function watchVideo(i) {
  const v = S.videos[i];
  if (v) mediaPlayer.open(v.title, 'video');
}
function playSong(i) {
  const s = S.songs[i];
  if (s) mediaPlayer.open(s.title, 'song');
}
function playSongForVideo(i) {
  const v = S.videos[i];
  if (v) mediaPlayer.open(v.title + ' (Song Version)', 'song');
}
function stopMedia() {
  mediaPlayer.stop();
}
function toggleMediaPause() {
  mediaPlayer.togglePause();
}

/* ---------- Bread Shop & Rival Shops ---------- */
function renderBreadShop() {
  const set = (id, v) => {
    const e = document.getElementById(id);
    if (e) e.innerText = v;
  };
  set('breadCoins', fmt(S.coins));
  set('breadCount', BREAD.bread);
  set('breadOvenLv', BREAD.oven);
  set('breadOvenLv2', BREAD.oven);
  set('breadCustomers', BREAD.customers);
  set('breadRating', BREAD.rating.toFixed(1));
  set('breadDay', BREAD.day);
  set('breadGoal', BREAD.goal);
  set('breadUpgradeCost', 500 * BREAD.oven);
  set('breadDecorCost', 300 * (BREAD.decor + 1));
  set('breadRecipeCost', 1500 * BREAD.recipes.length);
  set('breadWorkers', BREAD.workers);
  set('breadTotalBaked', BREAD.totalBaked);
  set('breadTotalSold', BREAD.totalSold);
  set('breadTotalEarned', fmt(BREAD.totalEarned));
  set('breadTips', fmt(BREAD.tips));
  set('breadRecipesOwned', BREAD.recipes.length + '/6');
  set('breadRank', ' #' + getBreadLeaderboard(BREAD, S, RIVALS).rank);
  const bar = document.getElementById('breadBakeBar');
  if (bar) bar.style.width = BREAD.bakeProgress + '%';
  const pct = document.getElementById('breadBakePct');
  if (pct) pct.innerText = Math.floor(BREAD.bakeProgress) + '%';
  const msg = document.getElementById('breadShopMsg');
  if (msg) {
    msg.innerText =
      BREAD.soldToday >= BREAD.goal
        ? '🏆 DAILY GOAL DONE! Tap NEXT DAY!'
        : BREAD.rush && Date.now() < BREAD.rushUntil
          ? '⚡ RUSH! 2x PRICE!'
          : `Day ${BREAD.day} — Sell ${BREAD.goal - BREAD.soldToday} more for goal!`;
  }
  const bt = document.getElementById('breadTypes');
  if (bt) {
    bt.innerHTML = BREAD_TYPES.map((t) => {
      const owned = BREAD.recipes.includes(t.id);
      return `<button style="background:${owned ? t.color : '#ddd'};color:#000" onclick="bakeBread('${t.id}')">${t.emoji} ${t.name}<br><small>${owned ? breadPriceFor(BREAD, t.id) + ' coins' : '🔒 Recipe'}</small></button>`;
    }).join('');
  }
  const rl = document.getElementById('breadRecipeList');
  if (rl) {
    rl.innerText = BREAD.recipes
      .map((id) => {
        const t = BREAD_TYPES.find((x) => x.id === id);
        return t ? t.emoji + ' ' + t.name : id;
      })
      .join(' | ');
  }
  const cr = document.getElementById('breadCustomerRow');
  if (cr && Math.random() < 0.3) {
    cr.innerText = Array.from(
      { length: 1 + Math.floor(Math.random() * 4) },
      () => CUSTOMERS[Math.floor(Math.random() * CUSTOMERS.length)],
    ).join(' ');
  }
}

function bakeBread(type) {
  type = type || BREAD.recipes[0] || 'white';
  if (!BREAD.recipes.includes(type)) {
    showToast('🔒 Unlock recipe first!');
    return;
  }
  BREAD.bread++;
  BREAD.totalBaked++;
  BREAD.bakeProgress = 0;
  let i = 0;
  const iv = setInterval(() => {
    i += 20;
    BREAD.bakeProgress = i;
    const bar = document.getElementById('breadBakeBar');
    if (bar) bar.style.width = i + '%';
    if (i >= 100) {
      clearInterval(iv);
      BREAD.bakeProgress = 0;
    }
  }, 40);
  if (Math.random() < 0.05) {
    BREAD.bread += 2;
    showToast('💎 LUCKY! +2 extra bread!');
  }
  saveBread();
  playDing();
  showToast('🍞 Baked ' + type + '!');
  renderBreadShop();
  renderAll();
  renderBreadLeaderboard();
}

function checkBreadRankUp() {
  const r = getBreadLeaderboard(BREAD, S, RIVALS).rank;
  if (r === 1) unlockAchievement('Bread King!');
  if (r <= 3) showToast(`🏆 You are now #${r} on Bread Leaderboard!`);
}

function sellBread(n) {
  const res = sellBreadAction(BREAD, S, n);
  if (!res.ok) {
    showToast('Not enough bread! Bake more!');
    return;
  }
  if (res.goalDone) {
    showToast('🏆 DAILY GOAL DONE! Tap NEXT DAY!');
    fireConfetti(150);
  }
  saveBread();
  save();
  fireConfetti(30);
  playDing();
  showToast(`Sold ${n} bread! +${res.earn} coins!`);
  checkBreadRankUp();
  renderBreadShop();
  renderAll();
  renderBreadLeaderboard();
}

function sellAllBread() {
  if (BREAD.bread <= 0) {
    showToast('No bread!');
    return;
  }
  sellBread(BREAD.bread);
}

function serveCustomer() {
  const res = serveCustomerAction(BREAD, S);
  if (!res.ok) {
    showToast('No bread to serve!');
    return;
  }
  saveBread();
  save();
  playDing();
  showToast(`🧍 Customer tipped +${res.tip} coins!`);
  renderBreadShop();
  renderAll();
  renderBreadLeaderboard();
}

function upgradeOven() {
  const res = upgradeOvenAction(BREAD, S);
  if (!res.ok) {
    showToast('Need ' + res.cost + ' coins!');
    return;
  }
  saveBread();
  save();
  playDing();
  fireConfetti(80);
  showToast(`Oven Lv.${res.level}!`);
  renderBreadShop();
  renderAll();
}

function buyDecor() {
  const res = buyDecorAction(BREAD, S);
  if (!res.ok) {
    showToast('Need ' + res.cost + '!');
    return;
  }
  saveBread();
  save();
  showToast(`🎨 Decor Lv.${res.decor}! Rating +0.5!`);
  renderBreadShop();
  renderAll();
}

function buySign() {
  const res = buySignAction(BREAD, S);
  if (!res.ok) {
    showToast(res.alreadyOwned ? 'Already have sign!' : 'Need 800!');
    return;
  }
  saveBread();
  save();
  showToast('🪧 NEON SIGN! +20 customers!');
  renderBreadShop();
  renderAll();
}

function hirePigeon() {
  const res = hireWorkerAction(BREAD, S);
  if (!res.ok) {
    showToast('Need 1000!');
    return;
  }
  saveBread();
  save();
  playDing();
  showToast(`Hired worker! Total: ${res.workers}`);
  renderBreadShop();
  renderAll();
}

function buyRecipe() {
  const res = buyRecipeAction(BREAD, S);
  if (!res.ok) {
    showToast(res.allOwned ? 'You own ALL recipes!' : 'Need ' + res.cost + '!');
    return;
  }
  saveBread();
  save();
  fireConfetti(150);
  playDing();
  showToast(`📖 Unlocked ${res.recipe.name}!`);
  renderBreadShop();
  renderAll();
}

function breadRush() {
  if (BREAD.rush && Date.now() < BREAD.rushUntil) {
    showToast('Rush already active!');
    return;
  }
  BREAD.rush = true;
  BREAD.rushUntil = Date.now() + 10000;
  saveBread();
  showToast('⚡ BREAD RUSH! 2x price 10s! SELL NOW!');
  fireConfetti(100);
  renderBreadShop();
  setTimeout(() => {
    BREAD.rush = false;
    renderBreadShop();
    showToast('Rush over!');
  }, 10000);
}

function nextBreadDay() {
  const res = nextBreadDayAction(BREAD, S, RIVALS);
  if (!res.ok) {
    showToast(`Sell ${res.remaining} more bread first!`);
    return;
  }
  saveRivals();
  saveBread();
  save();
  fireConfetti(200);
  playDing();
  showToast(`🌅 Day ${res.day}! Bonus +${res.bonus} coins!`);
  renderBreadShop();
  renderAll();
  renderBreadLeaderboard();
}

function renderBreadLeaderboard() {
  const { all, you, rank } = getBreadLeaderboard(BREAD, S, RIVALS);
  const set = (id, v) => {
    const e = document.getElementById(id);
    if (e) e.innerText = v;
  };
  set('leaderYourRank', '#' + rank);
  set('leaderYourScore', fmt(you.score));
  set('sBreadRank', '#' + rank);
  const list = document.getElementById('leaderList');
  if (list) {
    list.innerHTML = all
      .map((p, i) => {
        const medal = i === 0 ? '🥇' : i === 1 ? '🥈' : i === 2 ? '🥉' : '#' + (i + 1);
        const rivalIdx = RIVALS.findIndex((r) => r.name === p.name);
        const btn = p.isYou
          ? '<span>👑 YOU!</span>'
          : `<button class="purple" onclick="visitRivalShop(${rivalIdx})" style="padding:6px;font-size:12px">🏪 VISIT SHOP!</button> <button class="red" onclick="challengeRival(${rivalIdx})" style="padding:6px;font-size:12px">⚔️ CHALLENGE!</button>`;
        return `<div class="leader-row ${p.isYou ? 'you' : ''} ${i === 0 ? 'first' : ''}"><span>${medal} ${p.emoji} <b>${p.name}</b><br><small>${p.shop} • Day ${p.day} • ⭐ ${p.rating.toFixed(1)}</small></span><span style="text-align:right"><b>${fmt(p.score)}</b><br><small>Sold: ${fmt(p.sold)}</small><br>${btn}</span></div>`;
      })
      .join('');
  }
  const vs = document.getElementById('leaderVs');
  if (vs) {
    const top = all[0];
    if (top.isYou) {
      vs.innerHTML = '<b>🏆 YOU ARE #1! BREAD KING!</b><br>You beat everyone! Claim prize!';
    } else {
      vs.innerHTML = `<b>You:</b> ${fmt(you.score)} (Day ${you.day}, Sold ${fmt(you.sold)})<br><b>#1 ${top.name}:</b> ${fmt(top.score)} (Day ${top.day}, Sold ${fmt(top.sold)})<br>You need <b>${fmt(top.score - you.score)}</b> more score to beat #1!`;
    }
  }
  const pt = document.getElementById('leaderPrizeText');
  if (pt) {
    pt.innerText = `Your rank #${rank} — #1 = +50,000 | #2 = +20,000 | #3 = +10,000 | #4-5 = +5,000 | Claimed: ${Object.keys(_leaderPrizesClaimed).join(', ') || 'None'}`;
  }
}

function renderHomeLeaderboard() {
  const { all } = getBreadLeaderboard(BREAD, S, RIVALS);
  const el = document.getElementById('homeLeaderboard');
  if (el) {
    el.innerHTML = all
      .slice(0, 3)
      .map(
        (p, i) =>
          `<div class="leader-row ${p.isYou ? 'you' : ''}"><span>${i === 0 ? '🥇' : i === 1 ? '🥈' : '🥉'} ${p.emoji} ${p.name}</span><b>${fmt(p.score)}</b></div>`,
      )
      .join('');
  }
}

function claimLeaderboardPrize() {
  const { rank } = getBreadLeaderboard(BREAD, S, RIVALS);
  const prizes = { 1: 50000, 2: 20000, 3: 10000, 4: 5000, 5: 5000 };
  const amt = prizes[rank] || 0;
  if (amt === 0) {
    showToast('Reach Top 5 to claim prize!');
    return;
  }
  if (_leaderPrizesClaimed['rank' + rank]) {
    showToast('Already claimed #' + rank + ' prize! Get to a higher rank!');
    return;
  }
  _leaderPrizesClaimed['rank' + rank] = true;
  S.coins += amt;
  saveRivals();
  save();
  fireConfetti(300);
  playDing();
  showToast(`🏆 Rank #${rank} Prize! +${amt.toLocaleString()} coins!`);
  renderAll();
  renderBreadLeaderboard();
}

function refreshRivals(silent) {
  refreshRivalsAction(RIVALS);
  saveRivals();
  if (!silent) showToast('Rivals baked more! Leaderboard updated!');
  renderBreadLeaderboard();
  renderAll();
}

function challengeRival(idx) {
  const r = RIVALS[idx];
  if (!r) return;
  _rivalChallenge = idx;
  const pop = document.getElementById('rivalPopup');
  pop.style.display = 'block';
  document.getElementById('rivalPopupTitle').innerText = `${r.emoji} Challenge ${r.name}!`;
  document.getElementById('rivalPopupBody').innerHTML = `<p><b>${r.shop}</b> — Day ${r.day} — ⭐ ${r.rating.toFixed(1)}</p><p>Score: <b>${fmt(r.score)}</b> | Sold: ${fmt(r.sold)} | Earned: ${fmt(r.earned)}</p><p>Your Score: <b>${fmt(breadScore(BREAD))}</b></p><p>If you WIN: Steal <b>5000 coins</b> + <b>+2000 score</b>!<br>If you LOSE: They steal <b>1000 coins</b>!</p>`;
}

function closeRivalPopup() {
  document.getElementById('rivalPopup').style.display = 'none';
  _rivalChallenge = null;
}

function doRivalChallenge() {
  if (_rivalChallenge === null) return;
  const r = RIVALS[_rivalChallenge];
  closeRivalPopup();
  const res = resolveRivalChallenge(BREAD, S, r);
  saveBread();
  save();
  saveRivals();
  if (res.won) {
    fireConfetti(200);
    playDing();
    showToast(`🏆 YOU BEAT ${r.name}! +5000 coins!`);
    unlockAchievement('Bread King!');
  } else {
    showToast(`😢 ${r.name} beat you! -1000 coins.`);
  }
  renderAll();
  renderBreadShop();
  renderBreadLeaderboard();
}

function stealCustomers() {
  if (BREAD.bread < 10) {
    showToast('Need 10 bread to steal customers!');
    return;
  }
  BREAD.bread -= 10;
  BREAD.customers += 15;
  BREAD.totalSold += 10;
  BREAD.totalEarned += 500;
  S.coins += 500;
  const idx = Math.floor(Math.random() * RIVALS.length);
  RIVALS[idx].score = Math.max(0, RIVALS[idx].score - 500);
  saveBread();
  save();
  saveRivals();
  showToast(`😈 Stole 15 customers from ${RIVALS[idx].name}! +500 coins!`);
  renderBreadLeaderboard();
  renderBreadShop();
  renderAll();
}

function renderRivalShops() {
  const el = document.getElementById('rivalShopsList');
  if (!el) return;
  el.innerHTML = RIVALS.map(
    (r, i) =>
      `<div class="card" style="background:#FFF3CD"><h3>${r.emoji} ${r.shop}</h3><p><b>Owner:</b> ${r.name} | ⭐ ${r.rating.toFixed(1)} | Day ${r.day} | Score ${fmt(r.score)}</p><p>🔥 Special: <b>${r.special}</b> — ${r.specialPrice} coins | Stock: ${r.stock}</p><p>🤫 Secret: <i>${r.visits > 0 ? r.secret : '🔒 Visit shop to reveal secret!'}</i></p><p>Visits: ${r.visits}</p><button class="purple" onclick="visitRivalShop(${i})">🏪 ENTER SHOP!</button></div>`,
  ).join('');
}

function visitRivalShop(idx) {
  const r = RIVALS[idx];
  r.visits = (r.visits || 0) + 1;
  saveRivals();
  showScreen('rivalshops');
  const detail = document.getElementById('rivalShopDetail');
  detail.style.display = 'block';
  document.getElementById('rivalShopTitle').innerText = `${r.emoji} ${r.shop} — Welcome!`;
  const menu = BREAD_TYPES.map((t) => {
    const rivalPrice = Math.max(5, Math.floor(t.price * (0.8 + r.rating * 0.05)));
    return `<div style="background:#fff;border-radius:10px;padding:10px;margin:6px 0;display:flex;justify-content:space-between;align-items:center"><span>${t.emoji} <b>${t.name}</b><br><small>Rival price: ${rivalPrice} coins | Your price: ${breadPriceFor(BREAD, t.id)}</small></span><button class="green" onclick="buyFromRival(${idx},'${t.id}',${rivalPrice})" style="width:auto;padding:8px">BUY!</button></div>`;
  }).join('');
  document.getElementById('rivalShopBody').innerHTML = `
    <p style="text-align:center;font-size:40px">${r.emoji} 🏪</p>
    <p><b>Owner:</b> ${r.name} says: <i>"${r.secret}"</i></p>
    <p>⭐ Rating ${r.rating.toFixed(1)} | Day ${r.day} | Sold ${fmt(r.sold)} | Earned ${fmt(r.earned)}</p>
    <p>🤫 <b>Secret Revealed:</b> ${r.secret} — Use this to beat them!</p>
    <p>💡 <b>Tip:</b> If their price is CHEAPER than yours, BUY from them and RESELL in your shop for profit!</p>
    <h3>🍞 Their Menu:</h3>${menu}
    <button class="red" onclick="challengeRival(${idx})">⚔️ CHALLENGE ${r.name}!</button>
    <button class="orange" onclick="spyOnRival(${idx})">🕵️ SPY! (Free - learn their recipe!)</button>
    <button class="pink" onclick="copyRivalRecipe(${idx})">📖 COPY RECIPE! (500 coins)</button>
  `;
  showToast(`🏪 You entered ${r.shop}!`);
  window.scrollTo(0, 0);
}

function closeRivalShop() {
  document.getElementById('rivalShopDetail').style.display = 'none';
  renderRivalShops();
}

function buyFromRival(idx, type, price) {
  const r = RIVALS[idx];
  const res = buyFromRivalAction(BREAD, S, r, type, price);
  if (!res.ok) {
    showToast(res.reason === 'coins' ? 'Not enough coins!' : r.name + ' is out of stock!');
    return;
  }
  saveBread();
  save();
  saveRivals();
  playDing();
  showToast(
    `Bought ${type} from ${r.name} for ${price}! Your sell price: ${res.myPrice} (Profit ${res.profit > 0 ? '+' + res.profit : '-' + Math.abs(res.profit)}!)`,
  );
  visitRivalShop(idx);
  renderAll();
}

function spyOnRival(idx) {
  const r = RIVALS[idx];
  const tips = [
    `🕵️ ${r.name} bakes at ${r.day}am every day!`,
    `🕵️ ${r.name}'s best seller is ${r.special}!`,
    `🕵️ ${r.name} has ${r.stock} bread in stock!`,
    `🕵️ ${r.name} is weak on Day ${r.day}! Challenge them now!`,
  ];
  showToast(tips[Math.floor(Math.random() * tips.length)]);
  BREAD.rating = Math.min(5, BREAD.rating + 0.1);
  saveBread();
  renderAll();
}

function copyRivalRecipe(idx) {
  const r = RIVALS[idx];
  const res = copyRivalRecipeAction(BREAD, S, r);
  if (!res.ok) {
    if (res.reason === 'coins') showToast('Need 500 coins!');
    else showToast(`You already have ${res.recipe.name}! Try another rival!`);
    return;
  }
  saveBread();
  save();
  fireConfetti(150);
  playDing();
  showToast(`📖 Copied ${res.recipe.name} from ${r.name}! You can now bake it!`);
  visitRivalShop(idx);
  renderBreadShop();
  renderAll();
}

/* ---------- Timers & Layout Sync ---------- */
setInterval(() => {
  if (Math.random() < 0.7) spawnBread();
}, 60000);

setInterval(() => {
  if (BREAD.workers > 0) {
    BREAD.bread += BREAD.workers;
    BREAD.totalBaked += BREAD.workers;
    saveBread();
    if (document.getElementById('breadshop')?.classList.contains('active')) renderBreadShop();
  }
}, 3000);

setInterval(() => {
  if (Math.random() < 0.6) {
    BREAD.customers++;
    if (BREAD.bread > 0 && Math.random() < 0.5) {
      BREAD.bread--;
      BREAD.totalSold++;
      BREAD.soldToday++;
      const earn = breadPrice(BREAD);
      S.coins += earn;
      BREAD.totalEarned += earn;
    }
    saveBread();
    save();
    if (document.getElementById('breadshop')?.classList.contains('active')) renderBreadShop();
  }
}, 15000);

function syncTopOffset() {
  const t = document.querySelector('.top');
  if (!t) return;
  document.documentElement.style.setProperty('--topH', Math.round(t.offsetHeight) + 'px');
}
window.addEventListener('resize', syncTopOffset);
window.addEventListener('orientationchange', syncTopOffset);
if (window.ResizeObserver) {
  const topEl = document.querySelector('.top');
  if (topEl) new ResizeObserver(syncTopOffset).observe(topEl);
}
syncTopOffset();
setTimeout(syncTopOffset, 400);

/* Expose handlers for inline HTML event attributes */
Object.assign(window, {
  applyShader,
  bakeBread,
  breadRush,
  buyDecor,
  buyFromRival,
  buyPrestige,
  buyRecipe,
  buyShader,
  buyShop,
  buySign,
  catchMove,
  challengeRival,
  claimCompletionBonus,
  claimLeaderboardPrize,
  claimQuest,
  closeRivalPopup,
  closeRivalShop,
  copyRivalRecipe,
  doPrestige,
  doRivalChallenge,
  exchangeGems,
  feedPet,
  flap,
  forceNextWave,
  freeCoins,
  hirePigeon,
  makeSong,
  makeVideo,
  nextBreadDay,
  nextWaveGo,
  openChest,
  openMail,
  pickRacer,
  playSong,
  playSongForVideo,
  playWithPet,
  recordVoice,
  refreshRivals,
  renamePet,
  resetGame,
  saveName,
  selectMusic,
  selectVideo,
  sellAllBread,
  sellBread,
  serveCustomer,
  showScreen,
  spyOnRival,
  startBattle,
  startCatch,
  startFlappy,
  startRace,
  stealCustomers,
  stopMedia,
  tapBread,
  tdStartRain,
  tdStartWave,
  toggleMediaPause,
  toggleRain,
  travelTo,
  upgradeOven,
  visitRivalShop,
  watchVideo,
});

/* ---------- Boot ---------- */
clampSave(S);
if (activeShader !== 'none' && ownedShaders.includes(activeShader) && SHADERS[activeShader]) {
  setShaderClass(SHADERS[activeShader].css);
}
initQuests();
renderVideoTypes();
renderMusicTypes();
renderBattle();
tdRenderTowerBtns();
tdRender();
renderShaderShop();
renderAchievements();
renderAll();
renderCompletion();
renderBreadShop();
renderBreadLeaderboard();
renderHomeLeaderboard();
renderRivalShops();
if (!_autoStarted) {
  _autoStarted = true;
  setInterval(() => {
    if (!S.prestigeItems?.autoUpload) return;
    const now = Date.now();
    if (now - _lastAutoVideo < 55000) return;
    if (isTyping()) return;
    _lastAutoVideo = now;
    makeVideo();
    showToast('Auto-Upload!');
  }, 60000);
}
setTimeout(() => spawnBread(), 5000);

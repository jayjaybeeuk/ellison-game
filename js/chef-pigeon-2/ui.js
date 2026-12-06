import { ALL_ITEMS, DAILY_REWARDS, PLAYTIME_REWARDS } from './data.js';
import { formatPlaytime, formatPlaytimeShort } from './storage.js';
import {
  getUnlockedCount,
  getElemCount,
  getFlavCount,
  getOriginalCount,
  isStage2Unlocked,
} from './logic.js';

export function updateStage2UI(save) {
  const unlocked = isStage2Unlocked(save.collection);
  document.getElementById('stage2MenuBtn').style.display = unlocked ? 'block' : 'none';
  document.getElementById('stage2LockedMsg').style.display = unlocked ? 'none' : 'block';
  document.getElementById('stage2Progress').textContent = getOriginalCount(save.collection) + '/41';
  document.getElementById('indexStage2Btn').style.display = unlocked ? 'inline-block' : 'none';
  document.getElementById('winStage2Btn').style.display = unlocked ? 'inline-block' : 'none';
  document.getElementById('stage2MenuMsg').innerHTML = unlocked
    ? '🔥 <b>STAGE 2 UNLOCKED!</b> You caught everything!'
    : '';
  document.getElementById('indexStage2Msg').textContent = unlocked
    ? '🔥 STAGE 2 UNLOCKED! You caught EVERYTHING!'
    : '🔒 Stage 2: Catch ALL 41 original to unlock! Flavoured Breads are Stage 2 only!';
  document.getElementById('stageBadge').innerHTML = save.stage2Champion
    ? '<span class="stage2Badge">🏆 STAGE 2 CHAMPION!</span>'
    : unlocked
      ? '<span class="stage2Badge">🔥 STAGE 2 UNLOCKED!</span>'
      : '';
}

export function updateBestDisplay(save, sessionPlaySeconds) {
  document.getElementById('bestScore').textContent = save.best;
  document.getElementById('menuBest').textContent = save.best;
  document.getElementById('menuCollection').textContent = getUnlockedCount(save.collection);
  document.getElementById('collectionCount').textContent = getUnlockedCount(save.collection);
  document.getElementById('menuDay').textContent = Math.min(30, save.dailyDay + 1);
  document.getElementById('menuPlaytime').textContent = formatPlaytimeShort(save.totalPlaySeconds);
  document.getElementById('totalPlaytimeText').textContent = formatPlaytimeShort(save.totalPlaySeconds);
  document.getElementById('playtimeText').textContent = formatPlaytime(sessionPlaySeconds);
  document.getElementById('elemCount').textContent = getElemCount(save.collection);
  document.getElementById('menuElem').textContent = getElemCount(save.collection);
  document.getElementById('flavCount').textContent = getFlavCount(save.collection);
  document.getElementById('menuFlav').textContent = getFlavCount(save.collection);
  const today = new Date().toDateString();
  const dailyComplete = save.dailyDay >= 30;
  const canClaim = !dailyComplete && save.lastClaim !== today;
  document.getElementById('menuDailyStatus').textContent = dailyComplete
    ? '🌈 Daily streak complete! Rainbow Gary unlocked!'
    : canClaim
      ? '🎁 Daily Reward Ready!'
      : '✅ Daily Claimed! Come back tomorrow!';
  let badge = '';
  if (save.rainbowGary) badge += '🌈🍞 ';
  if (save.rainbowKevin) badge += '🌈🥖 ';
  if (save.rainbowGary && save.rainbowKevin) badge += '🌈🌈 DOUBLE! ';
  if (save.kingPigeon) badge += '👑🔥 KING! ';
  if (save.stage2Champion) badge += '🏆 CHAMPION! ';
  if (canClaim) badge += '🎁 Daily Ready!';
  document.getElementById('dailyBadge').textContent = badge;
  updateStage2UI(save);
}

export function renderRewards(save) {
  const grid = document.getElementById('rewardGrid');
  grid.innerHTML = '';
  const today = new Date().toDateString();
  const nextDay = Math.min(30, save.dailyDay + 1);
  const dailyComplete = save.dailyDay >= 30;
  DAILY_REWARDS.forEach((r) => {
    const div = document.createElement('div');
    const claimed = save.claimedDays.includes(r.day);
    const isToday = r.day === nextDay;
    div.className = 'rewardCard' + (claimed ? ' claimed' : '') + (isToday ? ' today' : '') + (r.day === 30 ? ' day30' : '');
    div.innerHTML =
      '<b>Day ' +
      r.day +
      '</b><br><span style="font-size:24px">' +
      r.emoji +
      '</span><br><b>' +
      r.title +
      '</b><br>' +
      r.desc +
      '<br>' +
      (claimed ? '✅ CLAIMED' : isToday ? '👉 TODAY!' : '🔒 Locked');
    grid.appendChild(div);
  });
  document.getElementById('rewardDayText').textContent = nextDay;
  document.getElementById('rewardStatus').textContent = dailyComplete
    ? '🌈 Daily streak complete! Rainbow Gary unlocked!'
    : save.lastClaim === today
      ? '✅ Claimed today! Come back tomorrow!'
      : '🎁 Ready to claim Day ' + nextDay + '!';
  document.getElementById('rewardClaimText').textContent = dailyComplete
    ? 'You finished all 30 daily rewards! Rainbow Gary is yours forever!'
    : save.lastClaim === today
      ? 'You already claimed today. Come back tomorrow for Day ' + Math.min(30, save.dailyDay + 1) + '!'
      : 'Claim Day ' + nextDay + ': ' + DAILY_REWARDS[nextDay - 1].emoji + ' ' + DAILY_REWARDS[nextDay - 1].title + '!';
  document.getElementById('claimBtn').style.display = save.lastClaim === today || dailyComplete ? 'none' : 'inline-block';
  document.getElementById('claimBtn').textContent =
    nextDay === 30 ? '🌈🍞 CLAIM RAINBOW GARY!' : '🎁 CLAIM DAY ' + nextDay + ' REWARD!';
  document.getElementById('playtimeRewardText').textContent =
    formatPlaytime(save.totalPlaySeconds) + ' (' + Math.floor(save.totalPlaySeconds / 60) + '/60 mins)';

  const pGrid = document.getElementById('playGrid');
  pGrid.innerHTML = '';
  PLAYTIME_REWARDS.forEach((r) => {
    const claimed = save.claimedPlaytime.includes(r.mins);
    const ready = save.totalPlaySeconds >= r.mins * 60 && !claimed;
    const div = document.createElement('div');
    div.className = 'playCard' + (claimed ? ' done' : '') + (ready ? ' ready' : '') + (r.mins === 60 ? ' legend' : '');
    div.innerHTML =
      '<b>' +
      r.mins +
      ' Mins</b><br><span style="font-size:28px">' +
      r.emoji +
      '</span><br><b>' +
      r.title +
      '</b><br>' +
      r.desc +
      '<br>' +
      (claimed
        ? '✅ CLAIMED'
        : ready
          ? '<button onclick="claimPlaytime(' + r.mins + ')" style="padding:8px 12px;font-size:14px">🎁 CLAIM!</button>'
          : '🔒 Play ' +
            r.mins +
            ' mins total<br>Progress: ' +
            Math.min(100, Math.floor((save.totalPlaySeconds / (r.mins * 60)) * 100)) +
            '%');
    pGrid.appendChild(div);
  });
  document.getElementById('elemRewardText').textContent = getElemCount(save.collection);
  document.getElementById('flavRewardText').textContent = getFlavCount(save.collection);
}

export function renderIndex(save, lastUnlockedId) {
  const grid = document.getElementById('indexGrid');
  grid.innerHTML = '';
  ALL_ITEMS.forEach((item) => {
    const unlocked = !!save.collection[item.id];
    const count = save.collection[item.id] || 0;
    const div = document.createElement('div');
    div.className =
      'indexCard ' +
      (unlocked ? 'unlocked' : 'locked') +
      (item.id === lastUnlockedId ? ' new' : '') +
      (item.elemental ? ' elemental' : '') +
      (item.king ? ' king' : '') +
      (item.flavoured ? ' flavoured' : '');
    div.innerHTML = unlocked
      ? '<div style="font-size:28px">' +
        item.emoji +
        '</div><b>' +
        item.name +
        '</b><br>' +
        item.desc +
        '<br>Caught: ' +
        count +
        'x<br>✅ UNLOCKED 💾'
      : '<div style="font-size:28px">🔒</div><b>???</b><br>Not caught yet!<br>' +
        (item.id === 'rainbowGary'
          ? 'Only from Day 30 Reward!'
          : item.id === 'rainbowKevin'
            ? 'Only from 60 Mins Playtime!'
            : item.id === 'kingPigeon'
              ? 'Catch ALL 16 Elementals!'
              : item.flavoured
                ? 'Stage 2 ONLY!'
                : 'Keep playing!');
    if (item.dark) div.style.background = unlocked ? '#ffe0e0' : '#eee';
    if (item.id === 'rainbow') {
      div.style.background = unlocked ? 'linear-gradient(90deg,#ffcccc,#ccffcc,#ccccff)' : '#eee';
    }
    if (item.id === 'rainbowGary' || item.id === 'rainbowKevin') {
      div.style.background = unlocked ? 'linear-gradient(90deg,#ffcccc,#ffffcc,#ccffcc,#ccccff)' : '#eee';
    }
    grid.appendChild(div);
  });
  const count = getUnlockedCount(save.collection);
  document.getElementById('indexCount').textContent = count;
  const msg = document.getElementById('indexMsg');
  if (count === 47) msg.textContent = '🎉 COMPLETE! YOU CAUGHT THEM ALL! 47/47! LEGEND! + KING + FLAVOURED!';
  else if (count >= 40) msg.textContent = 'So close! Keep going!';
  else if (count >= 10) msg.textContent = 'Nice! You are collecting fast!';
  else msg.textContent = 'Start catching!';
}

export function renderLorePages(save) {
  const secretEl = document.getElementById('secretPage');
  if (save.collection.rainbow) {
    secretEl.innerHTML =
      '<h3>🔓 SECRET PAGE - UNLOCKED! 💾 SAVED!</h3><div class="secretBox"><h2>🌈 THE SECRET OF THE RAINBOW HEART 🌈</h2><p><i>You did it! You caught the 1 in 100,000 Rainbow Heart!</i></p><p>🍞 <b>Gary:</b> "Legend says the Rainbow Heart was made when a rainbow fell into our oven..."</p><p>🥖 <b>Kevin:</b> "And it mixed with starlight, love, and BREAD MAGIC! WHEEE!"</p><p>😈 <b>Evil Pigeon:</b> "NOOOO! How did you get it?! That was MY secret treasure!"</p><p>🐦‍⬛ <b>Chef Pigeon:</b> "Because bread is for EVERYONE! Even you, Evil Pigeon."</p><p>😭 <b>Evil Pigeon:</b> "...Really? Can I have some bread too?"</p><p>🍞 <b>Gary:</b> "Of course! Bread Day is for everyone!"</p><p style="font-size:30px">🌈🍞🥖🐦‍⬛😈❤️</p><p><b>SECRET ENDING UNLOCKED: Evil Pigeon becomes friends!</b></p></div>';
  } else {
    secretEl.innerHTML =
      '<h3>🔒 SECRET PAGE - LOCKED</h3><div class="secretLocked"><p style="font-size:40px">🔒🌈🔒</p><p><b>??? SECRET PAGE ???</b></p><p>Catch the <b>🌈 Rainbow Heart (0.001%)</b> to unlock!</p></div>';
  }

  const garyEl = document.getElementById('rainbowGaryPage');
  if (save.rainbowGary) {
    garyEl.innerHTML =
      '<h3>🔓 SECRET PAGE 2 - RAINBOW GARY! 🌈🍞</h3><div style="background:linear-gradient(90deg,#ffcccc,#ffffcc,#ccffcc,#ccccff);padding:12px;border-radius:12px;text-align:center"><h2>🌈🍞 RAINBOW GARY! 🍞🌈</h2><p><i>You came back for 30 DAYS! You are a TRUE Bread Legend!</i></p><p>🍞 <b>Rainbow Gary:</b> "I was just normal Gary... until the Rainbow Heart chose me!"</p><p>🥖 <b>Kevin:</b> "WHEEE! Gary! You are GLOWING!"</p><p>😈 <b>Evil Pigeon:</b> "HA! A rainbow loaf? I will CRUSH you!"</p><p>🍞 <b>Rainbow Gary:</b> "Watch me POWER UP!"</p>' +
      '<div class="garyStage"><div class="garyHero">🌈🍞</div><div class="blast">💥✨💥</div><div class="evilStage">😈🐦‍⬛</div></div>' +
      '<p class="powerText">⚡ POWERING UP... 100%... RAINBOW BLAST!!! 💥🌈💥</p>' +
      '<p>🍞 <b>Rainbow Gary:</b> "RAINBOW BREAD BLAST!!!"</p><p>😈 <b>Evil Pigeon:</b> "NOOOOO! MY BURNT TOAST! I\'M FLYING AWAY!!!"</p><p>🥖 <b>Kevin:</b> "WHEEE! HE FLEW TO THE MOON!"</p><p>🍞 <b>Rainbow Gary:</b> "Bread Day is SAVED!"</p><p style="font-size:30px">🌈🍞✨👑✨🍞🌈</p><p><b>🏆 RAINBOW GARY - DAY 30 LEGEND!</b></p></div>';
  } else {
    garyEl.innerHTML =
      '<h3>🔒 SECRET PAGE 2 - RAINBOW GARY - LOCKED</h3><div class="secretLocked"><p style="font-size:40px">🔒🌈🍞🔒</p><p><b>??? RAINBOW GARY ???</b></p><p>Claim <b>Daily Rewards for 30 DAYS</b> to unlock!</p><p>Current: Day ' +
      save.dailyDay +
      '/30</p></div>';
  }

  const kevinEl = document.getElementById('rainbowKevinPage');
  if (save.rainbowKevin) {
    kevinEl.innerHTML =
      '<h3>🔓 SECRET PAGE 3 - RAINBOW KEVIN! 🌈🥖</h3><div style="background:linear-gradient(90deg,#ffccff,#ffffcc,#ccffff,#ffcccc);padding:12px;border-radius:12px;text-align:center"><h2>🌈🥖 RAINBOW KEVIN! 🥖🌈</h2><p><i>You PLAYED for 1 HOUR TOTAL!</i></p><p>🥖 <b>Rainbow Kevin:</b> "WHEEE! I played for an HOUR and I turned RAINBOW!"</p><p>🍞 <b>Gary:</b> "Kevin! You are bouncing in every colour!"</p><p>😈 <b>Evil Pigeon:</b> "HA! A rainbow baguette? I will CRUSH you with 100 eggs!"</p><p>🥖 <b>Rainbow Kevin:</b> "Watch me POWER UP! WHEEEEEE!"</p>' +
      '<div class="kevinStage"><div class="kevinHero">🌈🥖</div><div class="blast">💥🌈💥</div><div class="evilStage">😈🐦‍⬛</div></div>' +
      '<p class="powerText">⚡ KEVIN POWERING UP... BOUNCING... 100%... RAINBOW BOUNCE BLAST!!! 💥🌈💥</p>' +
      '<p>🥖 <b>Rainbow Kevin:</b> "RAINBOW BOUNCE BLAST!!! BOING BOING BOING!"</p><p>😈 <b>Evil Pigeon:</b> "NOOOO! HE BOUNCED ON ME! I\'M FLYING TO THE MOON!!!"</p><p>🍞 <b>Gary:</b> "Kevin! You bounced him all the way to the stars!"</p><p>🥖 <b>Rainbow Kevin:</b> "WHEEE! That was the BEST BOUNCE EVER!"</p><p style="font-size:30px">🌈🥖✨👑✨🥖🌈</p><p><b>🏆 RAINBOW KEVIN - 1 HOUR PLAYTIME LEGEND!</b></p></div>';
  } else {
    kevinEl.innerHTML =
      '<h3>🔒 SECRET PAGE 3 - RAINBOW KEVIN - LOCKED</h3><div class="secretLocked"><p style="font-size:40px">🔒🌈🥖🔒</p><p><b>??? RAINBOW KEVIN ???</b></p><p>Play for <b>60 MINUTES TOTAL</b> to unlock!</p><p>Current: ' +
      formatPlaytime(save.totalPlaySeconds) +
      ' (' +
      Math.floor(save.totalPlaySeconds / 60) +
      '/60 mins)</p></div>';
  }

  const doubleEl = document.getElementById('doubleRainbowPage');
  if (save.rainbowGary && save.rainbowKevin) {
    doubleEl.innerHTML =
      '<h3>🔓 SECRET PAGE 4 - DOUBLE RAINBOW!!! 🌈🌈</h3><div style="background:linear-gradient(90deg,red,orange,yellow,green,blue,purple,red);padding:12px;border-radius:12px;text-align:center;color:white"><h2>🌈🌈 DOUBLE RAINBOW POWER!!! 🌈🌈</h2><p><i>You have BOTH Rainbow Gary AND Rainbow Kevin! The ULTIMATE legend!</i></p><p>🍞 <b>Rainbow Gary:</b> "Kevin! It\'s time! Let\'s FUSE!"</p><p>🥖 <b>Rainbow Kevin:</b> "WHEEE! FUSION TIME! GARY + KEVIN = ???"</p><p>😈 <b>Evil Pigeon:</b> "NO! Not fusion! Anything but fusion! I have 1000 eggs!"</p><p>🍞🥖 <b>BOTH:</b> "DOUBLE RAINBOW FUSION... GO!!!"</p>' +
      '<div class="doubleStage"><div class="doubleGary">🌈🍞</div><div class="doubleKevin">🌈🥖</div><div class="doubleBlast">💥🌈🌈💥</div><div class="evilStage">😈🐦‍⬛</div></div>' +
      '<p class="powerText">⚡⚡ FUSING... GARY + KEVIN... DOUBLE RAINBOW BLAST!!! 💥🌈🌈💥</p>' +
      '<p>🌈🍞🥖 <b>DOUBLE RAINBOW:</b> "DOUBLE RAINBOW MEGA BREAD BLAST!!!"</p><p>😈 <b>Evil Pigeon:</b> "NOOOOO! DOUBLE RAINBOW?! I\'M FLYING TO ANOTHER GALAXY!!!"</p><p>🐦‍⬛ <b>Chef Pigeon:</b> "Incredible! Together you are UNSTOPPABLE!"</p><p>🍞 <b>Rainbow Gary:</b> "We did it, Kevin!"</p><p>🥖 <b>Rainbow Kevin:</b> "WHEEE! BEST FUSION EVER! DOUBLE RAINBOW FOREVER!"</p><p style="font-size:30px">🌈🌈🍞🥖🌈🌈</p><p><b>🏆🏆 DOUBLE RAINBOW - ULTIMATE LEGEND!</b></p></div>';
  } else {
    doubleEl.innerHTML =
      '<h3>🔒 SECRET PAGE 4 - DOUBLE RAINBOW - LOCKED</h3><div class="secretLocked"><p style="font-size:40px">🔒🌈🌈🔒</p><p><b>??? DOUBLE RAINBOW ???</b></p><p>Get <b>BOTH</b> Rainbow Gary + Rainbow Kevin to unlock!</p><p>🌈🍞 Rainbow Gary: ' +
      (save.rainbowGary ? '✅ UNLOCKED' : '❌ Locked - Day 30 Daily') +
      '<br>🌈🥖 Rainbow Kevin: ' +
      (save.rainbowKevin ? '✅ UNLOCKED' : '❌ Locked - 60 Mins Playtime') +
      '</p></div>';
  }

  const kingEl = document.getElementById('kingPage');
  if (save.kingPigeon) {
    kingEl.innerHTML =
      '<h3>🔓 SECRET PAGE 5 - ELEMENTAL KING PIGEON! 👑🔥</h3><div style="background:linear-gradient(180deg,#000,#4a1a00,#ff9800);padding:12px;border-radius:12px;text-align:center;color:white"><h2>👑🔥 ELEMENTAL KING PIGEON! 🔥👑</h2><p><i>You caught ALL 16 Elementals! You are the ELEMENTAL MASTER!</i></p><p>⚡🍞 <b>Elemental Gary:</b> "I am Lightning Gary!"</p><p>💨🥖 <b>Elemental Kevin:</b> "I am Wind Kevin! WHEEE!"</p><p>🔥💧🌍❄️🌋✨ <b>All Elements:</b> "FUSE! FUSE! FUSE!"</p><p>🐦‍⬛ <b>Chef Pigeon:</b> "What is happening?! The whole sky is glowing!"</p><p>👑 <b>KING PIGEON:</b> "I AM BORN! I AM THE KING OF ALL ELEMENTS!"</p>' +
      '<div class="kingStage"><div class="kingElems">🔥💧⚡🌍💨❄️🌋✨</div><div class="kingHero">👑🐦‍⬛</div><div class="blast">💥👑💥</div><div class="evilStage">😈🐦‍⬛</div></div>' +
      '<p class="powerText">⚡👑 KING POWERING UP... FIRE + WATER + LIGHTNING + EARTH + WIND + ICE + LAVA + COSMIC... 100%... ELEMENTAL KING BLAST!!! 💥👑🔥💥</p>' +
      '<p>👑 <b>King Pigeon:</b> "ELEMENTAL KING MEGA BLAST!!! FIRE TORNADO! WATER WAVE! LIGHTNING STORM! EARTHQUAKE! ICE BLIZZARD! LAVA VOLCANO! COSMIC BEAM!!!"</p><p>😈 <b>Evil Pigeon:</b> "NOOOOO! ALL ELEMENTS AT ONCE?! I\'M FLYING TO THE END OF THE UNIVERSE!!!"</p><p>🍞 <b>Gary:</b> "The King is... incredible!"</p><p>🥖 <b>Kevin:</b> "WHEEE! HE HAS A CROWN MADE OF LIGHTNING AND A CAPE MADE OF FIRE!"</p><p>👑 <b>King Pigeon:</b> "Bread Day is SAVED FOREVER!"</p><p style="font-size:30px">👑🔥💧⚡🌍💨❄️🌋✨👑</p><p><b>🏆🏆🏆 ELEMENTAL KING PIGEON - ULTIMATE ELEMENTAL MASTER!</b></p></div>';
  } else {
    kingEl.innerHTML =
      '<h3>🔒 SECRET PAGE 5 - ELEMENTAL KING PIGEON - LOCKED</h3><div class="secretLocked"><p style="font-size:40px">🔒👑🔥🔒</p><p><b>??? ELEMENTAL KING PIGEON ???</b></p><p>Catch <b>ALL 16 Elementals</b> to unlock the King!</p><p>Current Elementals: ' +
      getElemCount(save.collection) +
      '/16</p></div>';
  }

  const stage2El = document.getElementById('stage2Page');
  if (save.stage2Beaten) {
    stage2El.innerHTML =
      '<h3>🔓 SECRET PAGE 6 - STAGE 2 CHAMPION! 🏆🔥</h3><div style="background:linear-gradient(180deg,#000,#4a1a00,#ff9800);padding:12px;border-radius:12px;text-align:center;color:white"><h2>🏆🔥 STAGE 2 CHAMPION! 🔥🏆</h2><p><i>You caught EVERYTHING and you BEAT Stage 2!</i></p><p>😈👑 <b>Dark King Pigeon:</b> "I am Evil + King FUSED! You cannot beat me!"</p><p>👑 <b>King Pigeon:</b> "Yes he can! He caught EVERYTHING!"</p><p>🌈🍞 <b>Rainbow Gary:</b> "Go! Gary Power!"</p><p>🌈🥖 <b>Rainbow Kevin:</b> "WHEEE! Kevin Power!"</p><p>🌈🌈 <b>Double Rainbow:</b> "Double Rainbow Power!"</p><p>🐦‍⬛ <b>Chef Pigeon:</b> "And MY power! BREAD POWER!"</p>' +
      '<div class="kingStage"><div class="kingElems">🔥💧⚡🌍💨❄️🌋✨🌈🌈👑</div><div class="kingHero">🏆🐦‍⬛</div><div class="blast">💥🏆💥</div><div class="evilStage">😈👑🐦‍⬛</div></div>' +
      '<p class="powerText">⚡🏆 FINAL POWER UP... ALL POWERS COMBINED... 100%... ULTIMATE BREAD BLAST!!! 💥🏆🌈🔥💥</p>' +
      '<p>🏆 <b>YOU:</b> "ULTIMATE BREAD BLAST!!! EVERYTHING POWER!!!"</p><p>😈👑 <b>Dark King:</b> "NOOOOO! EVERYTHING POWER?! I\'M FLYING TO THE END OF EVERYTHING!!!"</p><p>🍞 <b>Gary:</b> "We did it! Together!"</p><p>🥖 <b>Kevin:</b> "WHEEE! BEST TEAM EVER!"</p><p>😈 <b>Evil Pigeon:</b> "Okay... I give up... Can I join Bread Day?"</p><p>🐦‍⬛ <b>Chef Pigeon:</b> "YES! Bread is for EVERYONE!"</p><p style="font-size:30px">🏆🍞🥖🐦‍⬛👑🌈🌈🔥🏆</p><p><b>🏆🏆🏆 STAGE 2 CHAMPION - YOU BEAT THE WHOLE GAME!</b></p><p><i>You are the TRUE Chef Pigeon Master!</i></p></div>';
  } else if (isStage2Unlocked(save.collection)) {
    stage2El.innerHTML =
      '<h3>🔓 SECRET PAGE 6 - STAGE 2 - UNLOCKED BUT NOT BEATEN!</h3><div class="secretLocked"><p style="font-size:40px">🔥👑🔒</p><p><b>STAGE 2 UNLOCKED!</b></p><p>You caught ALL 41 original! Now BEAT Stage 2 to unlock this page!</p><p>Final Boss: 😈👑 Dark King Pigeon - 25 HP! Goal: 1000 Points!</p><p>Go to Menu → STAGE 2!</p></div>';
  } else {
    stage2El.innerHTML =
      '<h3>🔒 SECRET PAGE 6 - STAGE 2 CHAMPION - LOCKED</h3><div class="secretLocked"><p style="font-size:40px">🔒🏆🔒</p><p><b>??? STAGE 2 CHAMPION ???</b></p><p>Catch ALL 41 original + Beat Stage 2 to unlock!</p><p>Current: ' +
      getOriginalCount(save.collection) +
      '/41</p></div>';
  }
}

export function updateHud(run) {
  document.getElementById('score').textContent = run.score;
  document.getElementById('level').textContent = run.isStage2 ? '2 - STORM' : run.level;
  document.getElementById('healthText').textContent = Math.max(0, run.health);
  const bar = document.getElementById('healthBar');
  bar.style.width = Math.max(0, run.health) + '%';
  if (run.health <= 30) bar.style.background = '#ff5252';
  else if (run.health <= 60) bar.style.background = '#ff9800';
  else bar.style.background = '#4caf50';
  const hud = document.getElementById('fsHud');
  if (hud) hud.textContent = '🏆 ' + run.score + ' | ❤️ ' + Math.max(0, run.health);
}

export function gameScale(gameEl) {
  const r = gameEl.getBoundingClientRect();
  return gameEl.offsetWidth ? r.width / gameEl.offsetWidth : 1;
}

export function updateFsUi() {
  const b = document.getElementById('fsBtn');
  if (!b) return;
  const on = document.body.classList.contains('fs');
  b.textContent = on ? '✕' : '⛶';
  b.title = on ? 'Exit full screen' : 'Full screen';
}

export function fitStage() {
  if (!document.body.classList.contains('fs')) {
    document.body.style.transform = '';
    document.body.style.width = '';
    return;
  }
  document.body.style.transform = 'none';
  document.body.style.width = 'max-content';
  const cw = document.body.scrollWidth || 1;
  const ch = document.body.scrollHeight || 1;
  let s = Math.min(window.innerWidth / cw, window.innerHeight / ch);
  if (!isFinite(s) || s <= 0) s = 1;
  const ox = Math.max(0, (window.innerWidth - cw * s) / 2);
  const oy = Math.max(0, (window.innerHeight - ch * s) / 2);
  document.body.style.transform = 'translate(' + ox + 'px,' + oy + 'px) scale(' + s + ')';
  window.scrollTo(0, 0);
}

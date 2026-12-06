import {
  ALL_ITEMS,
  DAILY_REWARDS,
  PLAYTIME_REWARDS,
  DARK_ELEMENTAL_MAP,
  GOOD_ELEMENTAL_MAP,
} from './data.js';

export function getUnlockedCount(collection) {
  return Object.keys(collection).length;
}

export function getElemCount(collection) {
  return ALL_ITEMS.filter((i) => i.elemental && collection[i.id]).length;
}

export function getFlavCount(collection) {
  return ALL_ITEMS.filter((i) => i.flavoured && collection[i.id]).length;
}

export function getOriginalCount(collection) {
  return ALL_ITEMS.filter((i) => !i.flavoured && collection[i.id]).length;
}

export function isStage2Unlocked(collection) {
  return getOriginalCount(collection) >= 41;
}

export function shouldUnlockKing(save) {
  return !save.kingPigeon && getElemCount(save.collection) >= 16;
}

export function unlockCollectionItem(save, id) {
  const isNew = !save.collection[id];
  save.collection[id] = (save.collection[id] || 0) + 1;
  const item = ALL_ITEMS.find((i) => i.id === id) || null;
  let kingUnlocked = false;
  if (shouldUnlockKing(save)) {
    save.kingPigeon = true;
    save.collection.kingPigeon = (save.collection.kingPigeon || 0) + 1;
    save.pendingBonus += 2000;
    kingUnlocked = true;
  }
  return { isNew, item, kingUnlocked };
}

export function claimDailyReward(save, today) {
  if (save.lastClaim === today) {
    return { claimed: false, alreadyClaimed: true };
  }
  if (save.dailyDay >= 30) {
    return { claimed: false, alreadyClaimed: false, completed: true, nextDay: 30 };
  }
  const nextDay = Math.min(30, save.dailyDay + 1);
  const reward = DAILY_REWARDS[nextDay - 1];
  save.dailyDay = nextDay;
  save.lastClaim = today;
  save.claimedDays.push(nextDay);
  if (reward.bonus) save.pendingBonus += reward.bonus;

  let unlockedRainbowGary = false;
  let unlockedDoubleRainbow = false;
  if (nextDay === 30) {
    save.rainbowGary = true;
    save.collection.rainbowGary = (save.collection.rainbowGary || 0) + 1;
    unlockedRainbowGary = true;
    if (save.rainbowKevin) unlockedDoubleRainbow = true;
  }
  return {
    claimed: true,
    alreadyClaimed: false,
    nextDay,
    reward,
    unlockedRainbowGary,
    unlockedDoubleRainbow,
  };
}

export function claimPlaytimeReward(save, mins) {
  if (save.claimedPlaytime.includes(mins) || save.totalPlaySeconds < mins * 60) {
    return { claimed: false };
  }
  const reward = PLAYTIME_REWARDS.find((x) => x.mins === mins);
  if (!reward) return { claimed: false };
  save.claimedPlaytime.push(mins);
  if (reward.bonus) save.pendingBonus += reward.bonus;

  let unlockedRainbowKevin = false;
  let unlockedDoubleRainbow = false;
  if (mins === 60) {
    save.rainbowKevin = true;
    save.collection.rainbowKevin = (save.collection.rainbowKevin || 0) + 1;
    unlockedRainbowKevin = true;
    if (save.rainbowGary) unlockedDoubleRainbow = true;
  }
  return {
    claimed: true,
    reward,
    unlockedRainbowKevin,
    unlockedDoubleRainbow,
  };
}

export function rollSpawnItem(isStage2, rng = Math.random) {
  const r = rng();
  let type = 'flour';
  let emoji = '🌾';
  let pts = 10;
  let isDark = false;
  let darkName = '';
  let collectId = 'flour';
  let isElemental = false;
  let elemName = '';
  let isFlavoured = false;
  let flavName = '';
  const cssClasses = ['item'];

  const elemChance = isStage2 ? 0.5 : 0.08;
  const darkChance = isStage2 ? 0.45 : 0.35;
  // Stage 2 flavoured bread gets its own roll so it no longer consumes the roll
  // that drives the shared power-up, egg and food table below.
  const flavouredRoll = isStage2 ? rng() : 1;
  // Egg and food bands sit after the dark band, so when Stage 2 runs the dark
  // band to 45% the remaining bands are squeezed into the space that is left.
  // In Stage 1 this is a no-op (dark ends at 35%, so the scale is 1).
  const EGG_WIDTH = 0.08;
  const FIRST_FOOD = 0.43;
  const eggEnd = darkChance + EGG_WIDTH;
  const foodScale = (1 - eggEnd) / (1 - FIRST_FOOD);
  const foodAt = (threshold) => eggEnd + (threshold - FIRST_FOOD) * foodScale;

  if (isStage2 && flavouredRoll < 0.15) {
    type = 'flavoured';
    cssClasses.push('flavoured');
    const fr = rng();
    if (fr < 0.28) {
      emoji = '🧀🍞';
      pts = 80;
      collectId = 'flavCheese';
      flavName = 'Cheese Bread';
    } else if (fr < 0.5) {
      emoji = '🧄🍞';
      pts = 120;
      collectId = 'flavGarlic';
      flavName = 'Garlic Bread';
    } else if (fr < 0.68) {
      emoji = '🍓🍞';
      pts = 150;
      collectId = 'flavStrawberry';
      flavName = 'Strawberry Bread';
    } else if (fr < 0.84) {
      emoji = '🫐🍞';
      pts = 200;
      collectId = 'flavBlueberry';
      flavName = 'Blueberry Bread';
    } else if (fr < 0.97) {
      emoji = '🍫🍞';
      pts = 250;
      collectId = 'flavChocolate';
      flavName = 'Chocolate Bread';
    } else {
      emoji = '🌈🍞';
      pts = 500;
      collectId = 'flavRainbow';
      flavName = 'Rainbow Bread';
    }
    isFlavoured = true;
  } else if (r < 0.00001) {
    emoji = '🌈❤️';
    type = 'rainbow';
    pts = 1000;
    collectId = 'rainbow';
    cssClasses.push('rainbow');
  } else if (r < 0.02) {
    emoji = '💛';
    type = 'golden';
    pts = 100;
    collectId = 'golden';
    cssClasses.push('golden');
  } else if (r < 0.06) {
    emoji = '🛡️';
    type = 'shield';
    pts = 0;
    collectId = 'shield';
  } else if (r < 0.1) {
    emoji = '🧲';
    type = 'magnet';
    pts = 0;
    collectId = 'magnet';
  } else if (r < 0.14) {
    emoji = '❤️';
    type = 'heart';
    pts = 0;
    collectId = 'heart';
  } else if (r < 0.18) {
    emoji = '🖤';
    type = 'darkheart';
    pts = -100;
    collectId = 'darkheart';
    cssClasses.push('darkheart');
  } else if (r < darkChance) {
    isDark = true;
    cssClasses.push('dark');
    const dr = rng();
    if (dr < 0.14) {
      emoji = '🌾';
      type = 'dark';
      pts = -10;
      darkName = 'Dark Flour';
      collectId = 'darkFlour';
    } else if (dr < 0.28) {
      emoji = '🍬';
      type = 'dark';
      pts = -15;
      darkName = 'Dark Sugar';
      collectId = 'darkSugar';
    } else if (dr < 0.42) {
      emoji = '🍞';
      type = 'dark';
      pts = -20;
      darkName = 'Burnt Gary';
      collectId = 'darkGary';
    } else if (dr < 0.56) {
      emoji = '🧈';
      type = 'dark';
      pts = -25;
      darkName = 'Burnt Butter';
      collectId = 'darkButter';
    } else if (dr < 0.7) {
      emoji = '🥖';
      type = 'dark';
      pts = -30;
      darkName = 'Burnt Kevin';
      collectId = 'darkKevin';
    } else if (dr < 0.85) {
      emoji = '🥛';
      type = 'dark';
      pts = -35;
      darkName = 'Spoiled Milk';
      collectId = 'darkMilk';
    } else {
      emoji = '🍫';
      type = 'dark';
      pts = -40;
      darkName = 'Dark Chocolate';
      collectId = 'darkChocolate';
    }
    if (rng() < elemChance) {
      isElemental = true;
      pts *= 10;
      cssClasses.push('elemental');
      const mapped = DARK_ELEMENTAL_MAP[collectId];
      if (mapped) {
        emoji = mapped[0];
        darkName = mapped[1];
        collectId = mapped[2];
        elemName = darkName;
      }
    }
  } else if (r < eggEnd) {
    emoji = '🥚';
    type = 'egg';
    pts = 0;
    collectId = 'egg';
  } else if (r < foodAt(0.49)) {
    emoji = '🌾';
    type = 'flour';
    pts = 10;
    collectId = 'flour';
  } else if (r < foodAt(0.56)) {
    emoji = '🍬';
    type = 'sugar';
    pts = 15;
    collectId = 'sugar';
  } else if (r < foodAt(0.63)) {
    emoji = '🍞';
    type = 'gary';
    pts = 20;
    collectId = 'gary';
  } else if (r < foodAt(0.7)) {
    emoji = '🧈';
    type = 'butter';
    pts = 25;
    collectId = 'butter';
  } else if (r < foodAt(0.77)) {
    emoji = '🥖';
    type = 'kevin';
    pts = 30;
    collectId = 'kevin';
  } else if (r < foodAt(0.84)) {
    emoji = '🥛';
    type = 'milk';
    pts = 35;
    collectId = 'milk';
  } else if (r < foodAt(0.92)) {
    emoji = '🍫';
    type = 'chocolate';
    pts = 40;
    collectId = 'chocolate';
  } else {
    emoji = '⭐';
    type = 'star';
    pts = 50;
    collectId = 'star';
  }

  if (
    !isElemental &&
    !isDark &&
    !isFlavoured &&
    ['flour', 'sugar', 'gary', 'butter', 'kevin', 'milk', 'chocolate', 'star'].includes(type)
  ) {
    if (rng() < elemChance) {
      isElemental = true;
      pts *= 10;
      cssClasses.push('elemental');
      const mapped = GOOD_ELEMENTAL_MAP[type];
      emoji = mapped[0];
      elemName = mapped[1];
      collectId = mapped[2];
    }
  }

  return {
    type,
    emoji,
    pts,
    isDark,
    darkName,
    collectId,
    isElemental,
    elemName,
    isFlavoured,
    flavName,
    cssClasses,
  };
}

export function applyMagnetStep(ix, playerX, type) {
  let next = ix;
  if (type !== 'egg' && type !== 'dark' && type !== 'darkheart' && type !== 'shield' && type !== 'magnet') {
    if (next < playerX) next += 6;
    if (next > playerX) next -= 6;
  }
  if (type === 'dark' || type === 'darkheart' || type === 'egg') {
    if (next < playerX) next -= 3;
    if (next > playerX) next += 3;
  }
  return next;
}

export function checkBossTrigger(run) {
  if (!run.isStage2 && run.score >= 500 && run.level === 1) {
    return {
      nextLevel: 2,
      hp: 10,
      icon: '😈🐦‍⬛',
      text: '😈 BOSS! EVIL PIGEON! Tap / SPACE / HIT! HP: 10',
    };
  }
  if (run.isStage2 && run.score >= 1000 && run.bossHP === 0 && run.level === 2) {
    return {
      nextLevel: 3,
      hp: 25,
      icon: '😈👑🐦‍⬛',
      text: '😈👑 FINAL BOSS! DARK KING PIGEON! Tap / SPACE / HIT! HP: 25',
    };
  }
  return null;
}

export function resolveItemCatch(run, item, hasShield) {
  const result = {
    activateShield: false,
    activateMagnet: false,
    sound: null,
    message: null,
    gameOverReason: null,
    unlockId: item.collectId,
  };
  const maxHp = run.isStage2 ? 80 : 100;

  if (item.type === 'shield') {
    result.activateShield = true;
  } else if (item.type === 'magnet') {
    result.activateMagnet = true;
  } else if (item.type === 'flavoured') {
    run.score += item.pts;
    result.sound = 'flavoured';
    result.message = '🍞 FLAVOURED! ' + item.flavName + '! +' + item.pts + ' Pts! Yummy!';
  } else if (item.type === 'rainbow') {
    run.health = run.isStage2 ? Math.min(80, run.health + 50) : 100;
    run.score += 1000;
    result.sound = 'rainbow';
    result.activateShield = true;
    result.activateMagnet = true;
    result.message = '🌈 RAINBOW HEART!!! +1000 POINTS + FULL HEALTH + SHIELD + MAGNET!!! LEGENDARY!!!';
  } else if (item.type === 'golden') {
    run.health = run.isStage2 ? Math.min(80, run.health + 30) : 100;
    run.score += 100;
    result.sound = 'golden';
    result.message = '💛 GOLDEN HEART!!! +100 POINTS! JACKPOT!';
  } else if (item.type === 'heart') {
    run.health = Math.min(maxHp, run.health + 30);
    result.sound = 'heart';
    result.message = '❤️ +30 HEALTH! You feel better!';
  } else if (item.type === 'darkheart') {
    run.health = Math.min(maxHp, run.health + 30);
    run.score -= 100;
    result.sound = 'darkheart';
    result.message = '🖤 Dark Heart! +30 Health BUT -100 Points! It was a GAMBLE!';
    if (run.score < 0) {
      result.gameOverReason = 'Oh no! Your points went below 0! The Dark Heart tricked you! 🖤';
    }
  } else if (item.type === 'egg') {
    if (hasShield) {
      result.sound = 'blocked';
      result.message = '🛡️ Shield BLOCKED the egg!';
      result.unlockId = null;
    } else {
      const dmg = run.isStage2 ? 40 : 34;
      run.health -= dmg;
      result.sound = 'splat';
      result.message = '🥚 SPLAT! -' + dmg + ' Health!';
      if (run.health <= 0) {
        run.health = 0;
        result.gameOverReason = 'Oh no! Your health hit 0! Too many eggs! 🥚';
      }
    }
  } else if (item.type === 'dark') {
    run.score += item.pts;
    result.sound = item.isElemental ? 'elemental' : 'dark';
    result.message = item.isElemental
      ? '🔥 ELEMENTAL DARK! ' + item.darkName + '! ' + item.pts + '! x10 DANGER!'
      : '😈 DARK! ' + item.darkName + '! ' + item.pts + '! DODGE THE BLACK + RED!';
    if (run.score < 0) run.score = 0;
  } else {
    run.score += item.pts;
    if (item.isElemental) {
      result.sound = 'elemental';
      result.message = '🔥 ELEMENTAL! ' + item.elemName + '! +' + item.pts + '! x10 VALUE!!!';
    } else {
      const sounds = {
        gary: 'gary',
        kevin: 'kevin',
        flour: 'catch',
        sugar: 'sugar',
        butter: 'butter',
        milk: 'milk',
        chocolate: 'chocolate',
        star: 'win',
      };
      const messages = {
        gary: 'Gary: "Nice catch!"',
        kevin: 'Kevin: "WHEEE! +30!"',
        sugar: 'Sugar! Sweet! +15! 🍬',
        butter: 'Buttery! Smooth! +25! 🧈',
        milk: 'Milk! Fresh! +35! 🥛',
        chocolate: 'Chocolate! Yummy! +40! 🍫',
        star: 'STAR BONUS! +50!',
      };
      result.sound = sounds[item.type] || 'catch';
      result.message = messages[item.type] || null;
    }
  }

  return result;
}

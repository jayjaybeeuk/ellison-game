export const SAVE_KEY = 'chefPigeonSave';

export const DAILY_REWARDS = [];
for (let d = 1; d <= 29; d++) {
  if (d % 7 === 0) {
    DAILY_REWARDS.push({ day: d, emoji: '💛', title: 'Golden Heart', desc: '+100 Pts bonus!', bonus: 100 });
  } else if (d % 5 === 0) {
    DAILY_REWARDS.push({ day: d, emoji: '🛡️🧲', title: 'Shield + Magnet', desc: 'Power-up pack!' });
  } else if (d % 3 === 0) {
    DAILY_REWARDS.push({ day: d, emoji: '❤️❤️', title: 'Double Heart', desc: '+60 Health bonus!' });
  } else {
    DAILY_REWARDS.push({ day: d, emoji: '⭐', title: 'Star Bonus', desc: '+' + d * 10 + ' Pts!', bonus: d * 10 });
  }
}
DAILY_REWARDS.push({
  day: 30,
  emoji: '🌈🍞',
  title: 'RAINBOW GARY!',
  desc: 'LEGENDARY! Unlocks Secret Page!',
  bonus: 1000,
});

export const PLAYTIME_REWARDS = [
  { mins: 1, emoji: '⭐', title: 'First Minute!', desc: '+10 Pts bonus', bonus: 10 },
  { mins: 5, emoji: '🛡️', title: 'Shield Pack', desc: '+50 Pts bonus', bonus: 50 },
  { mins: 10, emoji: '💛', title: 'Golden Bonus', desc: '+100 Pts bonus', bonus: 100 },
  { mins: 15, emoji: '🧲', title: 'Magnet Pack', desc: '+150 Pts bonus', bonus: 150 },
  { mins: 30, emoji: '⭐⭐', title: 'Half Hour Hero!', desc: '+500 Pts bonus', bonus: 500 },
  { mins: 45, emoji: '❤️❤️❤️', title: 'Triple Heart!', desc: '+750 Pts bonus', bonus: 750 },
  { mins: 60, emoji: '🌈🥖', title: 'RAINBOW KEVIN!', desc: 'LEGENDARY! 1 HOUR! Secret Page!', bonus: 1000 },
];

export const FLAVOURED_BREADS = [
  { id: 'flavCheese', emoji: '🧀🍞', name: 'Cheese Bread', desc: '+80 - Cheesy + melty!', pts: 80 },
  { id: 'flavGarlic', emoji: '🧄🍞', name: 'Garlic Bread', desc: '+120 - Warm + garlicky!', pts: 120 },
  { id: 'flavStrawberry', emoji: '🍓🍞', name: 'Strawberry Bread', desc: '+150 - Sweet + pink!', pts: 150 },
  { id: 'flavBlueberry', emoji: '🫐🍞', name: 'Blueberry Bread', desc: '+200 - Juicy + blue!', pts: 200 },
  { id: 'flavChocolate', emoji: '🍫🍞', name: 'Chocolate Bread', desc: '+250 - Choco + gooey!', pts: 250 },
  { id: 'flavRainbow', emoji: '🌈🍞', name: 'Rainbow Bread', desc: '+500 - LEGENDARY! Rare!', pts: 500 },
];

export const ALL_ITEMS = [
  { id: 'flour', emoji: '🌾', name: 'Flour', desc: '+10 - Base of all bread' },
  { id: 'sugar', emoji: '🍬', name: 'Sugar', desc: '+15 - Sweet hug' },
  { id: 'gary', emoji: '🍞', name: 'Gary', desc: '+20 - THE bread' },
  { id: 'butter', emoji: '🧈', name: 'Butter', desc: '+25 - Melted sunshine' },
  { id: 'kevin', emoji: '🥖', name: 'Kevin', desc: '+30 - WHEEE!' },
  { id: 'milk', emoji: '🥛', name: 'Milk', desc: '+35 - Moon Cows' },
  { id: 'chocolate', emoji: '🍫', name: 'Chocolate', desc: '+40 - Treasure' },
  { id: 'star', emoji: '⭐', name: 'Star', desc: '+50 - Fallen star' },
  { id: 'darkFlour', emoji: '🌾', name: 'Dark Flour', desc: '-10 - Turned to ash', dark: true },
  { id: 'darkSugar', emoji: '🍬', name: 'Dark Sugar', desc: '-15 - Bitter sadness', dark: true },
  { id: 'darkGary', emoji: '🍞', name: 'Burnt Gary', desc: '-20 - Evil twin!', dark: true },
  { id: 'darkButter', emoji: '🧈', name: 'Burnt Butter', desc: '-25 - Smoke + regret', dark: true },
  { id: 'darkKevin', emoji: '🥖', name: 'Burnt Kevin', desc: '-30 - Says BOOOO!', dark: true },
  { id: 'darkMilk', emoji: '🥛', name: 'Spoiled Milk', desc: '-35 - Do NOT drink', dark: true },
  { id: 'darkChocolate', emoji: '🍫', name: 'Dark Choc', desc: '-40 - Steals points', dark: true },
  { id: 'egg', emoji: '🥚', name: 'Egg', desc: '-34 Health - SPLAT!' },
  { id: 'shield', emoji: '🛡️', name: 'Shield', desc: 'Blocks eggs 5s' },
  { id: 'magnet', emoji: '🧲', name: 'Magnet', desc: 'Pulls food 5s' },
  { id: 'heart', emoji: '❤️', name: 'Heart', desc: '+30 Health' },
  { id: 'darkheart', emoji: '🖤', name: 'Dark Heart', desc: '+30 Health -100 Pts GAMBLE!', dark: true },
  { id: 'golden', emoji: '💛', name: 'Golden Heart', desc: '+100 Health +100 Pts!' },
  { id: 'rainbow', emoji: '🌈❤️', name: 'Rainbow Heart', desc: '+1000! LEGENDARY!' },
  { id: 'rainbowGary', emoji: '🌈🍞', name: 'Rainbow Gary', desc: 'Day 30 Reward ONLY!' },
  { id: 'rainbowKevin', emoji: '🌈🥖', name: 'Rainbow Kevin', desc: '60 Mins Playtime ONLY!' },
  { id: 'elemFlour', emoji: '🔥🌾', name: 'Fire Flour', desc: '+100 - x10! HOT!', elemental: true },
  { id: 'elemSugar', emoji: '💧🍬', name: 'Water Sugar', desc: '+150 - x10! Splash!', elemental: true },
  { id: 'elemGary', emoji: '⚡🍞', name: 'Lightning Gary', desc: '+200 - x10! ZAP!', elemental: true },
  { id: 'elemButter', emoji: '🌍🧈', name: 'Earth Butter', desc: '+250 - x10! Strong!', elemental: true },
  { id: 'elemKevin', emoji: '💨🥖', name: 'Wind Kevin', desc: '+300 - x10! FAST!', elemental: true },
  { id: 'elemMilk', emoji: '❄️🥛', name: 'Ice Milk', desc: '+350 - x10! Freezing!', elemental: true },
  { id: 'elemChocolate', emoji: '🌋🍫', name: 'Lava Chocolate', desc: '+400 - x10! BOOM!', elemental: true },
  { id: 'elemStar', emoji: '✨⭐', name: 'Cosmic Star', desc: '+500 - x10! SPACE!', elemental: true },
  { id: 'elemDarkFlour', emoji: '🔥🌾', name: 'Dark Fire Flour', desc: '-100 - x10 DANGER!', elemental: true, dark: true },
  { id: 'elemDarkSugar', emoji: '💧🍬', name: 'Dark Water Sugar', desc: '-150 - x10 DANGER!', elemental: true, dark: true },
  { id: 'elemDarkGary', emoji: '⚡🍞', name: 'Dark Lightning Gary', desc: '-200 - x10 DANGER!', elemental: true, dark: true },
  { id: 'elemDarkButter', emoji: '🌍🧈', name: 'Dark Earth Butter', desc: '-250 - x10 DANGER!', elemental: true, dark: true },
  { id: 'elemDarkKevin', emoji: '💨🥖', name: 'Dark Wind Kevin', desc: '-300 - x10 DANGER!', elemental: true, dark: true },
  { id: 'elemDarkMilk', emoji: '❄️🥛', name: 'Dark Ice Milk', desc: '-350 - x10 DANGER!', elemental: true, dark: true },
  { id: 'elemDarkChocolate', emoji: '🌋🍫', name: 'Dark Lava Choc', desc: '-400 - x10 DANGER!', elemental: true, dark: true },
  { id: 'elemDarkStar', emoji: '✨⭐', name: 'Dark Cosmic Star', desc: '-500 - x10 DANGER!', elemental: true, dark: true },
  { id: 'kingPigeon', emoji: '👑🐦‍⬛🔥', name: 'Elemental King Pigeon', desc: 'All 16 Elementals! FUSION!', king: true },
  { id: 'flavCheese', emoji: '🧀🍞', name: 'Cheese Bread', desc: '+80 - Cheesy + melty! Stage 2 ONLY!', flavoured: true },
  { id: 'flavGarlic', emoji: '🧄🍞', name: 'Garlic Bread', desc: '+120 - Warm + garlicky! Stage 2 ONLY!', flavoured: true },
  { id: 'flavStrawberry', emoji: '🍓🍞', name: 'Strawberry Bread', desc: '+150 - Sweet + pink! Stage 2 ONLY!', flavoured: true },
  { id: 'flavBlueberry', emoji: '🫐🍞', name: 'Blueberry Bread', desc: '+200 - Juicy + blue! Stage 2 ONLY!', flavoured: true },
  { id: 'flavChocolate', emoji: '🍫🍞', name: 'Chocolate Bread', desc: '+250 - Choco + gooey! Stage 2 ONLY!', flavoured: true },
  { id: 'flavRainbow', emoji: '🌈🍞', name: 'Rainbow Bread', desc: '+500 - LEGENDARY! Rare! Stage 2 ONLY!', flavoured: true },
];

export const DARK_ELEMENTAL_MAP = {
  darkFlour: ['🔥🌾', 'Dark Fire Flour', 'elemDarkFlour'],
  darkSugar: ['💧🍬', 'Dark Water Sugar', 'elemDarkSugar'],
  darkGary: ['⚡🍞', 'Dark Lightning Gary', 'elemDarkGary'],
  darkButter: ['🌍🧈', 'Dark Earth Butter', 'elemDarkButter'],
  darkKevin: ['💨🥖', 'Dark Wind Kevin', 'elemDarkKevin'],
  darkMilk: ['❄️🥛', 'Dark Ice Milk', 'elemDarkMilk'],
  darkChocolate: ['🌋🍫', 'Dark Lava Choc', 'elemDarkChocolate'],
};

export const GOOD_ELEMENTAL_MAP = {
  flour: ['🔥🌾', 'Fire Flour', 'elemFlour'],
  sugar: ['💧🍬', 'Water Sugar', 'elemSugar'],
  gary: ['⚡🍞', 'Lightning Gary', 'elemGary'],
  butter: ['🌍🧈', 'Earth Butter', 'elemButter'],
  kevin: ['💨🥖', 'Wind Kevin', 'elemKevin'],
  milk: ['❄️🥛', 'Ice Milk', 'elemMilk'],
  chocolate: ['🌋🍫', 'Lava Chocolate', 'elemChocolate'],
  star: ['✨⭐', 'Cosmic Star', 'elemStar'],
};

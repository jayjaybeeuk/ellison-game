export function createFlappyState(best = 0) {
  return { playing: false, y: 140, vy: 0, pipes: [], score: 0, timer: null, best };
}

export function stepFlappy(flappy, rng = Math.random) {
  if (!flappy.playing) return { gameOver: false, scored: false };
  flappy.vy += 0.5;
  flappy.y += flappy.vy;
  flappy.pipes.forEach((p) => {
    p.x -= 3;
  });
  if (flappy.pipes.length && flappy.pipes[flappy.pipes.length - 1].x < 180) {
    flappy.pipes.push({ x: 320, gapY: 60 + rng() * 120 });
  }
  let scored = false;
  const first = flappy.pipes[0];
  if (first && first.x < 50 && !first.scored) {
    first.scored = true;
    flappy.score++;
    scored = true;
  }
  if (flappy.pipes.length && flappy.pipes[0].x < -40) {
    flappy.pipes.shift();
  }
  let hit = flappy.y < 0 || flappy.y > 250;
  flappy.pipes.forEach((pipe) => {
    if (50 + 15 > pipe.x && 50 - 15 < pipe.x + 40) {
      if (flappy.y < pipe.gapY || flappy.y > pipe.gapY + 70) hit = true;
    }
  });
  if (hit) flappy.playing = false;
  return { gameOver: hit, scored };
}

export function createCatchState(best = 0) {
  return { playing: false, x: 160, breads: [], caught: 0, missed: 0, timer: null, best };
}

export function stepCatch(catchState, rng = Math.random) {
  if (!catchState.playing) return { gameOver: false };
  if (rng() < 0.08) {
    catchState.breads.push({ x: 20 + rng() * 280, y: 0, speed: 2 + rng() * 2 });
  }
  catchState.breads.forEach((b) => {
    b.y += b.speed;
  });
  catchState.breads = catchState.breads.filter((b) => {
    if (b.y > 230 && Math.abs(b.x - catchState.x) < 35) {
      catchState.caught++;
      return false;
    }
    if (b.y > 270) {
      catchState.missed++;
      return false;
    }
    return true;
  });
  const gameOver = catchState.missed >= 3;
  if (gameOver) catchState.playing = false;
  return { gameOver };
}

export function createRaceState(wins = 0) {
  return { playing: false, racers: [0, 0, 0, 0], pick: -1, bet: 0, timer: null, wins };
}

export function stepRace(race, rng = Math.random) {
  if (!race.playing) return { winner: -1 };
  race.racers = race.racers.map((x) => x + rng() * 5);
  const winner = race.racers.findIndex((x) => x >= 280);
  if (winner >= 0) race.playing = false;
  return { winner };
}

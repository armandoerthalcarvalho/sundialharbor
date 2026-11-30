import test from 'node:test';
import assert from 'node:assert/strict';
import {
  advanceBakeryRound,
  attemptGearLock,
  CHIMES_STRIKE_Y,
  CHIMES_TARGET_HITS,
  clearReefMismatch,
  createBakeryState,
  createChimesState,
  createClockworkState,
  createFishingState,
  createForgeState,
  createGardenState,
  createMeteorState,
  createReefState,
  FISHING_TARGET_CATCHES,
  flipReefCard,
  FORGE_TARGET_STRIKES,
  GARDEN_TARGET_BLOOMS,
  METEOR_ARENA_H,
  METEOR_TARGET_STARS,
  pluckChimeLane,
  stepChimesState,
  stepClockworkState,
  stepFishingState,
  stepForgeState,
  stepGardenState,
  stepMeteorState,
  strikeForgeAnvil,
  submitBakeryIngredient,
  tendGardenPlot,
  triggerFishingHook,
} from './minigameLogic';

const fixedRng = () => 0.5;

test('Fishing mini-game: waiting -> bite -> hook -> catch progress fills to victory', () => {
  let state = createFishingState(false, fixedRng);
  assert.equal(state.phase, 'waiting');

  for (let i = 0; i < 60 && state.phase === 'waiting'; i++) {
    state = stepFishingState(state, 0.05, false, fixedRng).next;
  }
  assert.equal(state.phase, 'bite');

  const hook = triggerFishingHook(state, fixedRng);
  assert.equal(hook.event, 'hooked');
  state = hook.next;
  assert.equal(state.phase, 'reeling');

  state.fishPos = 0.5;
  state.barPos = 0.5;
  state.barVel = 0;
  for (let i = 0; i < 100 && state.phase === 'reeling'; i++) {
    state.fishPos = state.barPos;
    state = stepFishingState(state, 0.04, false, fixedRng).next;
  }
  assert.equal(state.catches, 1);
  assert.equal(state.phase, 'caught_pause');

  state.catches = FISHING_TARGET_CATCHES;
  state.pauseTimer = 0.02;
  const finish = stepFishingState(state, 0.05, false, fixedRng);
  assert.equal(finish.event, 'won');
  assert.equal(finish.next.phase, 'won');
});

test('Fishing mini-game: repeated early hooks cause loss', () => {
  let state = createFishingState(false, fixedRng);
  for (let i = 0; i < state.maxMisses; i++) {
    state = triggerFishingHook(state, fixedRng).next;
  }
  assert.equal(state.phase, 'lost');
});

test('Clockwork mini-game: locking all 3 aligned rings wins and repeated misses lose', () => {
  let state = createClockworkState(false, fixedRng);
  state = stepClockworkState(state, 0.1);
  for (let i = 0; i < 3; i++) {
    state.rings[i].angle = state.rings[i].targetAngle;
    const res = attemptGearLock(state);
    state = res.next;
    if (i < 2) {
      assert.equal(res.result, 'perfect');
    } else {
      assert.equal(res.result, 'won');
    }
  }
  assert.equal(state.status, 'won');
  assert.ok(state.score > 400);

  let failState = createClockworkState(false, fixedRng);
  for (let i = 0; i < failState.maxAttempts; i++) {
    failState.rings[0].angle = failState.rings[0].targetAngle + Math.PI;
    failState = attemptGearLock(failState).next;
  }
  assert.equal(failState.status, 'lost');
});

test('Bakery mini-game: 3 rounds of accurate sequences win; mistakes deplete attempts', () => {
  let state = createBakeryState(false, fixedRng);
  state.phase = 'input';

  for (let round = 1; round <= 3; round++) {
    for (const ing of state.sequence) {
      state = submitBakeryIngredient(state, ing).next;
    }
    if (round < 3) {
      assert.equal(state.phase, 'round_clear');
      state = advanceBakeryRound(state, fixedRng);
      state.phase = 'input';
    }
  }
  assert.equal(state.phase, 'won');
  assert.ok(state.score > 500);

  let failState = createBakeryState(false, fixedRng);
  failState.phase = 'input';
  const wrongIng = ((failState.sequence[0] + 1) % 4) as 0 | 1 | 2 | 3;
  const m1 = submitBakeryIngredient(failState, wrongIng);
  assert.equal(m1.outcome, 'mistake');
  m1.next.phase = 'input';
  const m2 = submitBakeryIngredient(m1.next, wrongIng);
  assert.equal(m2.outcome, 'lost');
  assert.equal(m2.next.phase, 'lost');
});

test('Meteor catcher: catching stars wins and wisp hits deplete hearts to loss', () => {
  let state = createMeteorState(false);
  state.orbs.push({
    id: 99,
    kind: 'star',
    x: state.playerX,
    y: METEOR_ARENA_H - 22,
    vy: 10,
    vx: 0,
    radius: 7,
  });
  const catchRes = stepMeteorState(state, 0.016, 0, fixedRng);
  assert.ok(catchRes.events.includes('star'));
  assert.equal(catchRes.next.starsCaught, 1);

  catchRes.next.starsCaught = METEOR_TARGET_STARS - 1;
  catchRes.next.orbs.push({
    id: 100,
    kind: 'star',
    x: catchRes.next.playerX,
    y: METEOR_ARENA_H - 22,
    vy: 10,
    vx: 0,
    radius: 7,
  });
  const winRes = stepMeteorState(catchRes.next, 0.016, 0, fixedRng);
  assert.equal(winRes.next.status, 'won');

  let hurtState = createMeteorState(false);
  for (let h = 0; h < 3; h++) {
    hurtState.invulnTimer = 0;
    hurtState.orbs = [
      {
        id: 200 + h,
        kind: 'wisp',
        x: hurtState.playerX,
        y: METEOR_ARENA_H - 22,
        vy: 10,
        vx: 0,
        radius: 8,
      },
    ];
    hurtState = stepMeteorState(hurtState, 0.016, 0, fixedRng).next;
  }
  assert.equal(hurtState.hearts, 0);
  assert.equal(hurtState.status, 'lost');
});

test('Garden mini-game: tending 10 blooms wins and tapping briars causes loss', () => {
  let state = createGardenState(false);
  state = stepGardenState(state, 0.5, false, () => 0.5).next; // spawns a bloom

  for (let i = 0; i < GARDEN_TARGET_BLOOMS; i++) {
    state.plots[0] = { kind: 'bloom', timer: 1.8, maxTimer: 2.0 };
    const res = tendGardenPlot(state, 0);
    state = res.next;
    if (i < GARDEN_TARGET_BLOOMS - 1) {
      assert.equal(res.outcome, 'tended');
    } else {
      assert.equal(res.outcome, 'won');
    }
  }
  assert.equal(state.status, 'won');
  assert.ok(state.score > 500);

  let hurt = createGardenState(false);
  for (let i = 0; i < 3; i++) {
    hurt.plots[1] = { kind: 'briar', timer: 1.5, maxTimer: 1.5 };
    hurt = tendGardenPlot(hurt, 1).next;
  }
  assert.equal(hurt.status, 'lost');
});

test('Forge mini-game: 5 accurate hammer strikes win and misses lose', () => {
  let state = createForgeState(false, fixedRng);
  state = stepForgeState(state, 0.1);

  for (let i = 0; i < FORGE_TARGET_STRIKES; i++) {
    state.cursor = state.sweetCenter;
    const res = strikeForgeAnvil(state, false, fixedRng);
    state = res.next;
    if (i < FORGE_TARGET_STRIKES - 1) {
      assert.equal(res.result, 'perfect');
    } else {
      assert.equal(res.result, 'won');
    }
  }
  assert.equal(state.status, 'won');
  assert.ok(state.score > 700);

  let failState = createForgeState(false, fixedRng);
  for (let i = 0; i < failState.maxMisses; i++) {
    failState.cursor = failState.sweetCenter > 0.5 ? 0.0 : 1.0;
    failState = strikeForgeAnvil(failState, false, fixedRng).next;
  }
  assert.equal(failState.status, 'lost');
});

test('Reef mini-game: matching all 6 pairs wins and running out of turns loses', () => {
  let state = createReefState(false, fixedRng);
  const byRune = new Map<string, number[]>();
  state.cards.forEach((c, idx) => {
    const arr = byRune.get(c.rune) ?? [];
    arr.push(idx);
    byRune.set(c.rune, arr);
  });

  for (const pair of byRune.values()) {
    const r1 = flipReefCard(state, pair[0]);
    assert.equal(r1.outcome, 'first_flip');
    const r2 = flipReefCard(r1.next, pair[1]);
    state = r2.next;
  }
  assert.equal(state.status, 'won');
  assert.equal(state.pairsFound, 6);
  assert.ok(state.score > 500);

  // Mismatch exhaustion -> loss
  let failState = createReefState(false, fixedRng);
  const idxA = 0;
  const idxB = failState.cards.findIndex((c, i) => i !== 0 && c.rune !== failState.cards[0].rune);
  for (let t = 0; t < failState.maxTurns; t++) {
    failState = flipReefCard(failState, idxA).next;
    failState = flipReefCard(failState, idxB).next;
    failState = clearReefMismatch(failState);
  }
  assert.equal(failState.status, 'lost');
});

test('Chimes mini-game: plucking 12 aligned notes wins and misses deplete hearts', () => {
  let state = createChimesState(false);
  state = stepChimesState(state, 0.5, fixedRng).next;

  for (let i = 0; i < CHIMES_TARGET_HITS; i++) {
    state.notes = [{ id: 10 + i, lane: 1, y: CHIMES_STRIKE_Y, speed: 0.5 }];
    const res = pluckChimeLane(state, 1);
    state = res.next;
    if (i < CHIMES_TARGET_HITS - 1) {
      assert.equal(res.result, 'perfect');
    } else {
      assert.equal(res.result, 'won');
    }
  }
  assert.equal(state.status, 'won');
  assert.ok(state.score > 700);

  let failState = createChimesState(false);
  for (let h = 0; h < failState.maxHearts; h++) {
    failState = pluckChimeLane(failState, 0).next; // empty lane miss
  }
  assert.equal(failState.status, 'lost');
});

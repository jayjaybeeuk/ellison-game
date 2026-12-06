import { describe, it, beforeEach, afterEach } from 'node:test';
import assert from 'node:assert/strict';
import * as audio from '../js/chef-pigeon-2/audio.js';

let originals;

beforeEach(() => {
  originals = { window: globalThis.window, setTimeout: globalThis.setTimeout };
  globalThis.setTimeout = (fn) => {
    fn();
    return 0;
  };
});

afterEach(() => {
  globalThis.window = originals.window;
  globalThis.setTimeout = originals.setTimeout;
});

describe('Chef Pigeon 2 — audio', () => {
  it('degrades gracefully without Web Audio and plays every effect with it', () => {
    globalThis.window = {};
    audio.initSound();
    assert.doesNotThrow(() => audio.beep(440, 0.1));

    let notes = 0;
    class FakeAudioContext {
      constructor() {
        this.currentTime = 0;
        this.destination = {};
      }
      createOscillator() {
        notes++;
        return { type: 'square', frequency: { value: 0 }, connect() {}, start() {}, stop() {} };
      }
      createGain() {
        return { gain: { value: 0 }, connect() {} };
      }
    }

    globalThis.window = { AudioContext: FakeAudioContext };
    audio.initSound();
    audio.initSound(); // reuses the existing context
    assert.equal(Object.keys(audio.SOUND_EFFECTS).length, 25);
    Object.values(audio.SOUND_EFFECTS).forEach((play) => play());
    assert.ok(notes > 20);
  });
});

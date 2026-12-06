import { describe, it, beforeEach, afterEach } from 'node:test';
import assert from 'node:assert/strict';
import { createMediaPlayer } from '../js/pigeon-tube/media-player.js';

function makeCtx() {
  const calls = [];
  const target = {};
  return new Proxy(target, {
    get(t, prop) {
      if (prop in t) return t[prop];
      return (...args) => {
        calls.push([prop, ...args]);
      };
    },
    set(t, prop, value) {
      t[prop] = value;
      return true;
    },
  });
}

let originals;
let elements;
let intervalFn;
let cleared;
let toastMessages;

function fakeAudio({ failOnConstruct = false, failOnClose = false, failOnOscillator = false } = {}) {
  let notes = 0;
  class FakeAudioContext {
    constructor() {
      if (failOnConstruct) throw new Error('audio blocked');
      this.currentTime = 0;
      this.destination = {};
    }
    resume() {}
    close() {
      if (failOnClose) throw new Error('close failed');
    }
    createOscillator() {
      if (failOnOscillator) throw new Error('no oscillator');
      notes++;
      return { type: 'sine', frequency: { value: 0 }, connect() {}, start() {}, stop() {} };
    }
    createGain() {
      return { gain: { value: 0 }, connect() {} };
    }
  }
  return { FakeAudioContext, notes: () => notes };
}

beforeEach(() => {
  originals = {
    setInterval: globalThis.setInterval,
    clearInterval: globalThis.clearInterval,
    document: globalThis.document,
    window: globalThis.window,
  };
  elements = new Map();
  intervalFn = null;
  cleared = 0;
  toastMessages = [];

  globalThis.setInterval = (fn) => {
    intervalFn = fn;
    return 7;
  };
  globalThis.clearInterval = () => {
    cleared++;
  };
  elements.set('mediaPlayer', { style: {} });
  elements.set('mediaTitle', { innerText: '' });
  elements.set('mediaSub', { innerText: '' });
  elements.set('mediaCanvas', { getContext: () => makeCtx() });
  elements.set('mediaProgress', { innerText: '' });
  elements.set('mediaLyrics', { innerText: '' });
  globalThis.document = { getElementById: (id) => elements.get(id) || null };
  globalThis.window = {};
});

afterEach(() => {
  globalThis.setInterval = originals.setInterval;
  globalThis.clearInterval = originals.clearInterval;
  globalThis.document = originals.document;
  globalThis.window = originals.window;
});

function makePlayer(onFinish = () => {}) {
  return createMediaPlayer({ showToast: (message) => toastMessages.push(message), onFinish });
}

describe('Pigeon Tube — media player', () => {
  it('opens, pauses and stops a video', () => {
    globalThis.window = { AudioContext: fakeAudio().FakeAudioContext };
    const player = makePlayer();

    player.open('My Video', 'video');
    assert.equal(elements.get('mediaPlayer').style.display, 'flex');
    assert.match(elements.get('mediaTitle').innerText, /My Video/);
    assert.match(elements.get('mediaSub').innerText, /Watching/);
    assert.equal(typeof intervalFn, 'function');

    player.togglePause();
    assert.ok(toastMessages.includes('Paused!'));
    intervalFn();
    player.togglePause();
    assert.ok(toastMessages.includes('Playing!'));

    player.stop();
    assert.equal(elements.get('mediaPlayer').style.display, 'none');
    assert.equal(cleared, 1);
    assert.ok(toastMessages.some((m) => m.includes('Stopped')));
  });

  it('animates a song, plays notes, shows lyrics and finishes after 30 seconds', () => {
    const audio = fakeAudio();
    globalThis.window = { AudioContext: audio.FakeAudioContext };
    let finished = 0;
    const player = makePlayer(() => {
      finished++;
    });

    player.open('Song', 'music');
    for (let i = 0; i < 5; i++) intervalFn();
    assert.ok(elements.get('mediaLyrics').innerText.length > 0);
    assert.match(elements.get('mediaProgress').innerText, /\/ 30s/);
    assert.ok(audio.notes() > 0);

    for (let i = 0; i < 320; i++) intervalFn();
    assert.equal(finished, 1);
    assert.equal(elements.get('mediaPlayer').style.display, 'none');
  });

  it('does not advance when paused or stopped', () => {
    globalThis.window = { AudioContext: fakeAudio().FakeAudioContext };
    let finished = 0;
    const player = makePlayer(() => {
      finished++;
    });

    player.open('Paused', 'video');
    player.togglePause();
    const before = elements.get('mediaProgress').innerText;
    intervalFn();
    assert.equal(elements.get('mediaProgress').innerText, before);

    player.stop();
    intervalFn();
    assert.equal(finished, 0);
  });

  it('keeps running when the canvas has gone away', () => {
    globalThis.window = { AudioContext: fakeAudio().FakeAudioContext };
    const player = makePlayer();
    player.open('Missing Canvas', 'video');
    elements.delete('mediaCanvas');
    assert.doesNotThrow(() => intervalFn());
    player.stop();
  });

  it('ignores notes that fail to play', () => {
    globalThis.window = { AudioContext: fakeAudio({ failOnOscillator: true }).FakeAudioContext };
    const player = makePlayer();
    player.open('Broken Notes', 'music');
    assert.doesNotThrow(() => {
      for (let i = 0; i < 5; i++) intervalFn();
    });
    player.stop();
  });

  it('survives audio that cannot start or close', () => {
    globalThis.window = { AudioContext: fakeAudio({ failOnConstruct: true }).FakeAudioContext };
    const player = makePlayer();
    player.open('No Audio', 'video');
    assert.equal(elements.get('mediaPlayer').style.display, 'flex');
    player.stop();

    globalThis.window = { AudioContext: fakeAudio({ failOnClose: true }).FakeAudioContext };
    const failing = makePlayer();
    failing.open('Bad Close', 'music');
    assert.doesNotThrow(() => failing.stop());
  });
});

import { PIGEON_MELODIES, PIGEON_LYRICS } from './data.js';

export function createMediaPlayer({ showToast, onFinish }) {
  let media = { playing: false, paused: false, timer: null, ctx: null, time: 0, type: 'video', title: '', lyricsIdx: 0 };

  function playNote(freq, dur = 0.25) {
    if (!media.ctx || media.paused) return;
    try {
      const o = media.ctx.createOscillator();
      const g = media.ctx.createGain();
      o.type = media.type === 'video' ? 'square' : 'sine';
      o.frequency.value = freq;
      g.gain.value = 0.15;
      o.connect(g);
      g.connect(media.ctx.destination);
      o.start();
      o.stop(media.ctx.currentTime + dur);
    } catch {
      // ignore audio errors
    }
  }

  function stop() {
    media.playing = false;
    if (media.timer) clearInterval(media.timer);
    if (media.ctx) {
      try {
        media.ctx.close();
      } catch {
        // ignore
      }
    }
    const p = document.getElementById('mediaPlayer');
    if (p) p.style.display = 'none';
    showToast('Stopped! Hope you liked it!');
  }

  function tick() {
    if (!media.playing || media.paused) return;
    media.time += 0.1;
    const c = document.getElementById('mediaCanvas');
    if (!c) return;
    const ctx = c.getContext('2d');
    const t = media.time;
    const colors =
      media.type === 'video'
        ? ['#87ceeb', '#FFD700', '#FF6B9D', '#00E5FF']
        : ['#1a0b2e', '#4a00e0', '#FF00FF', '#FFAA00'];
    ctx.fillStyle = colors[Math.floor(t * 2) % colors.length];
    ctx.fillRect(0, 0, 320, 200);
    ctx.fillStyle = '#2ecc71';
    ctx.fillRect(0, 160, 320, 40);
    const bounce = Math.abs(Math.sin(t * 4)) * 20;
    const x = 100 + Math.sin(t * 1.5) * 60;
    const y = 120 - bounce;
    ctx.font = '70px Arial';
    ctx.textAlign = 'center';
    ctx.fillText('🐦', x, y);
    ctx.font = '30px Arial';
    ctx.fillText('🍞', 250 + Math.sin(t * 3) * 20, 60 + Math.cos(t * 3) * 15);
    ctx.fillText('⭐', 40 + Math.cos(t * 2) * 15, 50);
    ctx.fillText('🎵', 280, 140 + Math.sin(t * 5) * 10);
    ctx.font = 'bold 16px Arial';
    ctx.fillStyle = '#fff';
    ctx.fillText(media.title.slice(0, 20), 160, 190);
    const prog = document.getElementById('mediaProgress');
    if (prog) {
      prog.innerText = Math.floor(t) + 's / 30s — ' + (media.type === 'video' ? 'Watching...' : 'Listening...');
    }
    if (Math.floor(t * 2) !== media.lyricsIdx) {
      media.lyricsIdx = Math.floor(t * 2);
      const mel = PIGEON_MELODIES[Math.floor(t / 4) % PIGEON_MELODIES.length];
      const note = mel[media.lyricsIdx % mel.length];
      playNote(note, 0.3);
      if (media.lyricsIdx % 4 === 0) playNote(note / 2, 0.4);
      const lyric = PIGEON_LYRICS[media.lyricsIdx % PIGEON_LYRICS.length];
      const lyrEl = document.getElementById('mediaLyrics');
      if (lyrEl) lyrEl.innerText = lyric;
    }
    if (t >= 30) {
      stop();
      onFinish();
    }
  }

  function open(title, type) {
    const p = document.getElementById('mediaPlayer');
    if (p) p.style.display = 'flex';
    document.getElementById('mediaTitle').innerText = (type === 'video' ? '🎬 ' : '🎵 ') + title;
    document.getElementById('mediaSub').innerText =
      type === 'video' ? 'Now Watching on PigeonTube!' : 'Now Playing on PigeonTube Music!';
    media = { playing: true, paused: false, timer: null, ctx: null, time: 0, type, title, lyricsIdx: 0 };
    try {
      const AudioContextClass = window.AudioContext || window.webkitAudioContext;
      if (AudioContextClass) {
        media.ctx = new AudioContextClass();
        media.ctx.resume();
      }
    } catch {
      // ignore
    }
    if (media.timer) clearInterval(media.timer);
    media.timer = setInterval(tick, 100);
    showToast((type === 'video' ? 'Watching ' : 'Listening to ') + title + '!');
  }

  function togglePause() {
    media.paused = !media.paused;
    showToast(media.paused ? 'Paused!' : 'Playing!');
  }

  return { open, stop, togglePause };
}

/**
 * music.js — procedural focus music. NO AI, NO copyrighted songs, NO audio files.
 *
 * Every track is synthesized live with the Web Audio API from oscillators,
 * filtered noise, and (for guitar) Karplus-Strong plucked-string synthesis.
 * Nothing here is AI-generated; it is deterministic algorithmic audio.
 *
 * Tracks: coffee-shop, lofi, chill-guitar, rain, silent (opt-out).
 * Users can also load their own local audio files in the UI.
 *
 * Copyright note: RJ Pasin / Connor Elgie-style chill guitar is NOT bundled
 * (their recordings are copyrighted). This engine offers an original,
 * royalty-free "chill guitar" feel instead. See CREDITS.md.
 */

export const LICENSED_STREAMS = Object.freeze({
  'cc0-lofi': 'https://opengameart.org/sites/default/files/chilllofir-loop.ogg',
  'cc0-guitar': 'https://opengameart.org/sites/default/files/cozy_puzzle_in-game_3_bpm108_0.ogg',
});

export const TRACKS = [
  { id: 'cc0-lofi', name: 'Chill Lofi · CC0', icon: '♪', blurb: 'Online · omfgdude / qubodup' },
  { id: 'cc0-guitar', name: 'Cozy Guitar · CC0', icon: '♪', blurb: 'Online · MintoDog' },
  { id: 'coffee-shop', name: 'Coffee Shop', icon: '☕', blurb: 'Murmur, clinks, and warm room tone. Original synthesis.' },
  { id: 'lofi', name: 'Lofi Beats', icon: '🎧', blurb: 'Dusty chords, soft drums, vinyl crackle. Original synthesis.' },
  { id: 'chill-guitar', name: 'Chill Guitar', icon: '🎸', blurb: 'Plucked-string arpeggios (Karplus-Strong). Original, royalty-free.' },
  { id: 'jazz-cafe', name: 'Jazz Café', icon: '🎷', blurb: 'Swung seventh chords + brush noise. Original synthesis.' },
  { id: 'piano', name: 'Soft Piano', icon: '🎹', blurb: 'Gentle sine-piano phrases. Original synthesis.' },
  { id: 'chiptune', name: '8-Bit Focus', icon: '👾', blurb: 'Square-wave chiptune arpeggios. Retro, original.' },
  { id: 'night-owl', name: 'Night Owl', icon: '🦉', blurb: 'Warm pads + crickets. For late-night chapters.' },
  { id: 'forest', name: 'Forest Morning', icon: '🌲', blurb: 'Bird chirps, wind, leaves. Original synthesis.' },
  { id: 'ocean', name: 'Ocean Waves', icon: '🌊', blurb: 'Slow waves + gulls. Original synthesis.' },
  { id: 'rain', name: 'Rain on Window', icon: '🌧️', blurb: 'Soft rain + distant thunder. Original synthesis.' },
  { id: 'drone', name: 'Focus Drone', icon: '〰️', blurb: 'Minimal warm drone. Barely there.' },
  { id: 'silent', name: 'Silent (opt out)', icon: '🔇', blurb: 'No music. Just you and buddy.' },
];

export function getTrack(id) {
  return TRACKS.find((t) => t.id === id) || TRACKS[0];
}

/** Create (or reuse) an AudioContext. Must be called after user gesture. */
export function createAudioContext() {
  const AC = typeof window !== 'undefined' ? (window.AudioContext || window.webkitAudioContext) : null;
  if (!AC) return null;
  return new AC();
}

/** Brown noise buffer (for coffee shop / rain). */
export function brownNoiseBuffer(ctx, seconds = 4) {
  const len = Math.floor(ctx.sampleRate * seconds);
  const buffer = ctx.createBuffer(1, len, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  let last = 0;
  for (let i = 0; i < len; i++) {
    const white = Math.random() * 2 - 1;
    last = (last + 0.02 * white) / 1.02;
    data[i] = last * 3.5;
  }
  return buffer;
}

/** White noise buffer (for rain / crackle). */
export function whiteNoiseBuffer(ctx, seconds = 2) {
  const len = Math.floor(ctx.sampleRate * seconds);
  const buffer = ctx.createBuffer(1, len, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
  return buffer;
}

/** Karplus-Strong plucked string (algorithmic guitar, not AI). */
export function pluckString(ctx, freq, when, velocity = 0.5, decay = 2.5) {
  const dur = Math.max(0.5, decay);
  const len = Math.floor(ctx.sampleRate * dur);
  const buffer = ctx.createBuffer(1, len, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  const period = Math.max(2, Math.round(ctx.sampleRate / freq));
  for (let i = 0; i < period; i++) data[i] = (Math.random() * 2 - 1) * velocity;
  for (let i = period; i < len; i++) {
    data[i] = 0.996 * 0.5 * (data[i - period] + data[i - period + 1] || 0);
  }
  const src = ctx.createBufferSource();
  src.buffer = buffer;
  const gain = ctx.createGain();
  gain.gain.setValueAtTime(1, when);
  gain.gain.exponentialRampToValueAtTime(0.001, when + dur);
  src.connect(gain);
  return { src, gain };
}

/** Simple chord pad (detuned triangles). */
export function padChord(ctx, freqs, when, dur, dest, volume = 0.08) {
  const nodes = [];
  for (const f of freqs) {
    const osc = ctx.createOscillator();
    osc.type = 'triangle';
    osc.frequency.value = f;
    osc.detune.value = (Math.random() - 0.5) * 8;
    const g = ctx.createGain();
    g.gain.setValueAtTime(0, when);
    g.gain.linearRampToValueAtTime(volume, when + dur * 0.3);
    g.gain.setValueAtTime(volume, when + dur * 0.7);
    g.gain.linearRampToValueAtTime(0, when + dur);
    osc.connect(g).connect(dest);
    osc.start(when);
    osc.stop(when + dur + 0.1);
    nodes.push(osc);
  }
  return nodes;
}

/** Soft kick / hat for lofi. */
export function softDrum(ctx, when, dest, type = 'kick') {
  const osc = ctx.createOscillator();
  const g = ctx.createGain();
  if (type === 'kick') {
    osc.type = 'sine';
    osc.frequency.setValueAtTime(120, when);
    osc.frequency.exponentialRampToValueAtTime(40, when + 0.12);
    g.gain.setValueAtTime(0.5, when);
    g.gain.exponentialRampToValueAtTime(0.001, when + 0.18);
    osc.connect(g).connect(dest);
    osc.start(when);
    osc.stop(when + 0.2);
  } else {
    // hat = short filtered noise burst
    const src = ctx.createBufferSource();
    src.buffer = whiteNoiseBuffer(ctx, 0.05);
    const hp = ctx.createBiquadFilter();
    hp.type = 'highpass';
    hp.frequency.value = 7000;
    g.gain.setValueAtTime(0.12, when);
    g.gain.exponentialRampToValueAtTime(0.001, when + 0.05);
    src.connect(hp).connect(g).connect(dest);
    src.start(when);
    src.stop(when + 0.06);
  }
}

/**
 * Build a looping procedural track. Returns { stop() }.
 * @param {AudioContext} ctx
 * @param {string} trackId
 * @param {GainNode} dest
 */
export function buildTrack(ctx, trackId, dest) {
  if (!ctx || trackId === 'silent') return { stop() {} };
  const stops = [];
  const add = (node) => { stops.push(node); return node; };

  if (trackId === 'coffee-shop') {
    // A room with a pianist in the next corner: quiet chords, plucked notes,
    // an occasional cup. The old noise bed sounded like wind, so remove it.
    const chords = [[220,261.63,329.63,392],[174.61,220,261.63,329.63],
      [196,246.94,293.66,392],[164.81,220,261.63,329.63]];
    let bar = 0;
    const play = () => {
      const when = ctx.currentTime + 0.08;
      const notes = chords[bar++ % chords.length];
      padChord(ctx, notes, when, 5.9, dest, 0.027);
      for (let i = 0; i < 4; i++) {
        const osc = ctx.createOscillator(); osc.type = 'sine';
        osc.frequency.value = notes[[0,2,1,3][i]] * 2;
        const g = ctx.createGain(); const start = when + i * 1.25;
        g.gain.setValueAtTime(0,start);
        g.gain.linearRampToValueAtTime(0.075,start+0.02);
        g.gain.exponentialRampToValueAtTime(0.001,start+1.1);
        osc.connect(g).connect(dest); osc.start(start); osc.stop(start+1.15);
      }
    };
    play();
    stops.push({ stop: (() => { const id = setInterval(play, 6000); return () => clearInterval(id); })() });
    const clink = setInterval(() => {
      if (Math.random() > 0.65) return;
      const when=ctx.currentTime;
      const osc=ctx.createOscillator();osc.type='sine';osc.frequency.value=1100+Math.random()*600;
      const g=ctx.createGain();g.gain.setValueAtTime(0.018,when);
      g.gain.exponentialRampToValueAtTime(0.001,when+0.35);
      osc.connect(g).connect(dest);osc.start(when);osc.stop(when+0.4);
    }, 8000);
    stops.push({stop:()=>clearInterval(clink)});
  }

  if (trackId === 'rain') {
    const src = add(ctx.createBufferSource());
    src.buffer = whiteNoiseBuffer(ctx, 2);
    src.loop = true;
    const lp = ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.value = 1200;
    const g = ctx.createGain();
    g.gain.value = 0.25;
    src.connect(lp).connect(g).connect(dest);
    src.start();
    // Distant thunder: very low brown noise swell every ~25s
    const thunderTimer = setInterval(() => {
      if (Math.random() > 0.5) return;
      const when = ctx.currentTime;
      const t = ctx.createBufferSource();
      t.buffer = brownNoiseBuffer(ctx, 3);
      const tlp = ctx.createBiquadFilter();
      tlp.type = 'lowpass';
      tlp.frequency.value = 120;
      const tg = ctx.createGain();
      tg.gain.setValueAtTime(0, when);
      tg.gain.linearRampToValueAtTime(0.4, when + 0.8);
      tg.gain.linearRampToValueAtTime(0, when + 2.8);
      t.connect(tlp).connect(tg).connect(dest);
      t.start(when);
    }, 25000);
    stops.push({ stop: () => clearInterval(thunderTimer) });
  }

  if (trackId === 'lofi') {
    // Chord progression: Am7 – Fmaj7 – Cmaj7 – G6 (original, no samples)
    const chords = [
      [220, 261.63, 329.63, 392], // Am7-ish
      [174.61, 220, 261.63, 329.63], // Fmaj7-ish
      [196, 261.63, 329.63, 392], // Cmaj7-ish
      [196, 246.94, 293.66, 392], // G-ish
    ];
    let step = 0;
    const barDur = 4; // seconds per chord
    const schedule = () => {
      const when = ctx.currentTime + 0.1;
      padChord(ctx, chords[step % chords.length], when, barDur, dest, 0.07);
      // Soft drums: kick on 1 & 3.5, hat on 2 & 4 (lofi swing-ish)
      softDrum(ctx, when, dest, 'kick');
      softDrum(ctx, when + barDur * 0.5, dest, 'kick');
      softDrum(ctx, when + barDur * 0.25, dest, 'hat');
      softDrum(ctx, when + barDur * 0.75, dest, 'hat');
      step++;
    };
    schedule();
    const timer = setInterval(schedule, barDur * 1000);
    stops.push({ stop: () => clearInterval(timer) });
    // Vinyl crackle: sparse noise pops
    const crackle = setInterval(() => {
      if (Math.random() > 0.6) return;
      const when = ctx.currentTime;
      const s = ctx.createBufferSource();
      s.buffer = whiteNoiseBuffer(ctx, 0.02);
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.08, when);
      g.gain.exponentialRampToValueAtTime(0.001, when + 0.02);
      s.connect(g).connect(dest);
      s.start(when);
    }, 300);
    stops.push({ stop: () => clearInterval(crackle) });
  }

  if (trackId === 'jazz-cafe') {
    // Swung seventh chords (original) + brush noise
    const chords = [
      [220, 261.63, 311.13, 392], // Am7
      [174.61, 220, 261.63, 349.23], // Fmaj7
      [196, 261.63, 311.13, 392], // C7-ish
      [164.81, 220, 261.63, 329.63], // E7-ish
    ];
    let step = 0;
    const barDur = 3.2;
    const schedule = () => {
      const when = ctx.currentTime + 0.1;
      padChord(ctx, chords[step % chords.length], when, barDur, dest, 0.06);
      // Brush: short noise bursts with swing
      [0, barDur * 0.33, barDur * 0.66].forEach((off) => {
        const s = ctx.createBufferSource();
        s.buffer = whiteNoiseBuffer(ctx, 0.08);
        const bp = ctx.createBiquadFilter();
        bp.type = 'bandpass';
        bp.frequency.value = 3000;
        const g = ctx.createGain();
        g.gain.setValueAtTime(0.05, when + off);
        g.gain.exponentialRampToValueAtTime(0.001, when + off + 0.08);
        s.connect(bp).connect(g).connect(dest);
        s.start(when + off);
      });
      step++;
    };
    schedule();
    const timer = setInterval(schedule, barDur * 1000);
    stops.push({ stop: () => clearInterval(timer) });
  }

  if (trackId === 'piano') {
    // Gentle sine-piano phrases (original melody)
    const notes = [261.63, 329.63, 392, 523.25, 440, 392, 329.63, 293.66, 261.63, 329.63, 392, 440, 523.25, 587.33, 523.25, 440];
    let idx = 0;
    const play = () => {
      const when = ctx.currentTime + 0.05;
      for (let i = 0; i < 4; i++) {
        const f = notes[(idx + i) % notes.length];
        const osc = ctx.createOscillator();
        osc.type = 'sine';
        osc.frequency.value = f;
        const g = ctx.createGain();
        const t0 = when + i * 0.5;
        g.gain.setValueAtTime(0, t0);
        g.gain.linearRampToValueAtTime(0.15, t0 + 0.02);
        g.gain.exponentialRampToValueAtTime(0.001, t0 + 0.9);
        osc.connect(g).connect(dest);
        osc.start(t0);
        osc.stop(t0 + 1);
        stops.push(osc);
      }
      idx += 4;
    };
    play();
    const timer = setInterval(play, 2000);
    stops.push({ stop: () => clearInterval(timer) });
  }

  if (trackId === 'chiptune') {
    // 8-bit square-wave arpeggios (original)
    const scale = [440, 523.25, 587.33, 659.25, 783.99, 880];
    let step = 0;
    const play = () => {
      const when = ctx.currentTime + 0.05;
      for (let i = 0; i < 8; i++) {
        const f = scale[(step + i) % scale.length] * (i % 4 === 3 ? 0.5 : 1);
        const osc = ctx.createOscillator();
        osc.type = 'square';
        osc.frequency.value = f;
        const g = ctx.createGain();
        const t0 = when + i * 0.14;
        g.gain.setValueAtTime(0.05, t0);
        g.gain.exponentialRampToValueAtTime(0.001, t0 + 0.12);
        osc.connect(g).connect(dest);
        osc.start(t0);
        osc.stop(t0 + 0.14);
        stops.push(osc);
      }
      step += 2;
    };
    play();
    const timer = setInterval(play, 1120);
    stops.push({ stop: () => clearInterval(timer) });
  }

  if (trackId === 'night-owl') {
    // Warm pads + crickets (pulsed high sine)
    padChord(ctx, [110, 164.81, 220, 261.63], ctx.currentTime + 0.1, 8, dest, 0.06);
    const cricket = setInterval(() => {
      if (Math.random() > 0.5) return;
      const when = ctx.currentTime;
      for (let i = 0; i < 3; i++) {
        const osc = ctx.createOscillator();
        osc.type = 'sine';
        osc.frequency.value = 4200;
        const g = ctx.createGain();
        const t0 = when + i * 0.08;
        g.gain.setValueAtTime(0.03, t0);
        g.gain.exponentialRampToValueAtTime(0.001, t0 + 0.05);
        osc.connect(g).connect(dest);
        osc.start(t0);
        osc.stop(t0 + 0.06);
      }
    }, 1500);
    stops.push({ stop: () => clearInterval(cricket) });
    const padTimer = setInterval(() => padChord(ctx, [98, 146.83, 196, 246.94], ctx.currentTime + 0.1, 8, dest, 0.05), 8000);
    stops.push({ stop: () => clearInterval(padTimer) });
  }

  if (trackId === 'forest') {
    // Wind (filtered noise LFO) + bird chirps
    const wind = add(ctx.createBufferSource());
    wind.buffer = whiteNoiseBuffer(ctx, 2);
    wind.loop = true;
    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.value = 800;
    bp.Q.value = 0.4;
    const wg = ctx.createGain();
    wg.gain.value = 0.05;
    const lfo = ctx.createOscillator();
    lfo.frequency.value = 0.07;
    const lfoG = ctx.createGain();
    lfoG.gain.value = 0.03;
    lfo.connect(lfoG).connect(wg.gain);
    add(lfo);
    wind.connect(bp).connect(wg).connect(dest);
    wind.start();
    lfo.start();
    const birds = setInterval(() => {
      if (Math.random() > 0.6) return;
      const when = ctx.currentTime;
      const base = 2000 + Math.random() * 1500;
      for (let i = 0; i < 3; i++) {
        const osc = ctx.createOscillator();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(base, when + i * 0.12);
        osc.frequency.exponentialRampToValueAtTime(base * 1.4, when + i * 0.12 + 0.08);
        const g = ctx.createGain();
        g.gain.setValueAtTime(0.04, when + i * 0.12);
        g.gain.exponentialRampToValueAtTime(0.001, when + i * 0.12 + 0.1);
        osc.connect(g).connect(dest);
        osc.start(when + i * 0.12);
        osc.stop(when + i * 0.12 + 0.12);
      }
    }, 4000);
    stops.push({ stop: () => clearInterval(birds) });
  }

  if (trackId === 'ocean') {
    // Waves: brown noise with slow swell LFO
    const src = add(ctx.createBufferSource());
    src.buffer = brownNoiseBuffer(ctx, 4);
    src.loop = true;
    const lp = ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.value = 600;
    const g = ctx.createGain();
    g.gain.value = 0.3;
    const lfo = ctx.createOscillator();
    lfo.frequency.value = 0.08;
    const lfoG = ctx.createGain();
    lfoG.gain.value = 0.2;
    lfo.connect(lfoG).connect(g.gain);
    add(lfo);
    src.connect(lp).connect(g).connect(dest);
    src.start();
    lfo.start();
  }

  if (trackId === 'drone') {
    // Minimal warm drone (two detuned sines + slow filter)
    [110, 110.5, 165, 220.5].forEach((f) => {
      const osc = add(ctx.createOscillator());
      osc.type = 'sine';
      osc.frequency.value = f;
      const g = ctx.createGain();
      g.gain.value = 0.04;
      osc.connect(g).connect(dest);
      osc.start();
    });
  }

  if (trackId === 'chill-guitar') {
    // Pentatonic plucks over a warm pad. Original melody, Karplus-Strong.
    const scale = [220, 261.63, 293.66, 329.63, 392, 440, 523.25]; // A minor pent-ish
    const roots = [110, 87.31, 130.81, 98]; // A, F, C, G
    let step = 0;
    const pluck = () => {
      const when = ctx.currentTime + 0.05;
      const root = roots[Math.floor(step / 8) % roots.length];
      padChord(ctx, [root, root * 1.5, root * 2], when, 3.2, dest, 0.05);
      // 4 plucks per cycle, pseudo-random walk on the scale (deterministic-ish)
      const seq = [0, 2, 4, 3, 2, 4, 5, 4];
      for (let i = 0; i < seq.length; i++) {
        const f = scale[seq[i] % scale.length];
        const { src } = pluckString(ctx, f, when + i * 0.45, 0.35, 1.8);
        const g = ctx.createGain();
        g.gain.value = 0.5;
        src.connect(g).connect(dest);
        src.start(when + i * 0.45);
        stops.push(src);
      }
      step++;
    };
    pluck();
    const timer = setInterval(pluck, 3600);
    stops.push({ stop: () => clearInterval(timer) });
  }

  return {
    stop() {
      for (const n of stops) {
        try {
          if (n.stop) n.stop();
          if (n.disconnect) n.disconnect();
        } catch { /* already stopped */ }
      }
    },
  };
}

import { registry, type AssetDef } from './registry';
import { loadAsset } from './loader';
let ctx: AudioContext | null = null, master: GainNode, musicBus: GainNode, rain: GainNode;
export let volume = 0.4;
export let musicVolume = 0.25;
try { const v = Number(localStorage.getItem('volume') ?? 0.4); if (v >= 0 && v <= 1) volume = v; } catch { /* no storage */ }
try { const v = Number(localStorage.getItem('musicVolume') ?? 0.25); if (v >= 0 && v <= 1) musicVolume = v; } catch { /* no storage */ }
export function setVolume(v: number) {
  volume = v;
  if (ctx) master.gain.value = v;
  try { localStorage.setItem('volume', String(v)); } catch { /* ignore */ }
}
export function setMusicVolume(v: number) {
  musicVolume = v;
  if (ctx) musicBus.gain.value = v;
  try { localStorage.setItem('musicVolume', String(v)); } catch { /* ignore */ }
}
/** Browsers only allow sound after the first click or key. */
export function unlock() {
  if (ctx) return;
  ctx = new AudioContext();
  master = ctx.createGain(); master.gain.value = volume; master.connect(ctx.destination);
  musicBus = ctx.createGain(); musicBus.gain.value = musicVolume; musicBus.connect(ctx.destination);
  const noise = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
  noise.getChannelData(0).forEach((_, i, d) => { d[i] = Math.random() * 2 - 1; });
  const source = ctx.createBufferSource(), low = ctx.createBiquadFilter();
  source.buffer = noise; source.loop = true; low.type = 'lowpass'; low.frequency.value = 900;
  rain = ctx.createGain(); rain.gain.value = 0;
  source.connect(low).connect(rain).connect(master); source.start();
}
function tone(freq: number, at: number, length: number, level = 0.2, bus?: GainNode, wave: OscillatorType = 'triangle') {
  if (!ctx) return;
  const osc = ctx.createOscillator(), gain = ctx.createGain(), t = ctx.currentTime + at;
  osc.type = wave; osc.frequency.value = freq;
  gain.gain.setValueAtTime(level, t); gain.gain.exponentialRampToValueAtTime(0.001, t + length);
  osc.connect(gain).connect(bus ?? master); osc.start(t); osc.stop(t + length);
}
const SYNTH = {
  'sfx.ui.click': () => tone(520, 0, 0.06, 0.1),
  'sfx.ui.alert': () => { tone(440, 0, 0.18); tone(330, 0.16, 0.3); },
  'sfx.building.complete': () => { tone(523, 0, 0.2); tone(659, 0.12, 0.2); tone(784, 0.24, 0.4); },
  'sfx.ui.decree': () => { tone(392, 0, 0.18); tone(587, 0.12, 0.35); },
  'sfx.crime': () => { tone(220, 0, 0.25, 0.16, undefined, 'sawtooth'); tone(196, 0.15, 0.3, 0.12, undefined, 'sawtooth'); },
  'sfx.battle': () => { tone(130, 0, 0.2, 0.25, undefined, 'square'); tone(98, 0.1, 0.3, 0.22, undefined, 'sawtooth'); },
  'ambience.birds': () => { tone(2100, 0, 0.08, 0.05); tone(2600, 0.1, 0.1, 0.05); },
};
export async function play(id: keyof typeof SYNTH) {
  if (!ctx || !volume) return;
  const def = registry.find(a => a.id === id) as AssetDef;
  const file = await loadAsset(def, path => fetch(path).then(r => r.arrayBuffer()).then(b => ctx!.decodeAudioData(b)));
  if (!file) return SYNTH[id]();
  const source = ctx.createBufferSource();
  source.buffer = file; source.connect(master); source.start();
}

// Gentle medieval pentatonic lute progression (peaceful / winter / war moods).
const CHORDS: Record<string, number[][]> = {
  peace: [[293.66, 349.23, 440], [261.63, 329.63, 392], [220, 261.63, 329.63], [293.66, 392, 440]],
  winter: [[220, 261.63, 329.63], [196, 246.94, 293.66], [174.61, 220, 261.63], [220, 293.66, 329.63]],
  war: [[146.83, 220, 261.63], [130.81, 196, 246.94], [146.83, 207.65, 220], [110, 164.81, 220]],
};
let musicStep = 0, lastMusicAt = 0;
function tickMusic(mood: string, running: boolean) {
  if (!ctx || !musicVolume || !running) return;
  const now = performance.now();
  if (now - lastMusicAt < 1800) return;
  lastMusicAt = now;
  const prog = CHORDS[mood] ?? CHORDS.peace;
  const chord = prog[musicStep % prog.length];
  chord.forEach((f, idx) => tone(f, idx * 0.28, 1.5, 0.08, musicBus, 'sine'));
  musicStep++;
}

let seenAlerts = new Set<string>(), lastNote = 0;
export function soundscape(
  alerts: { key: string }[],
  log: { id: number; text: string }[],
  weather: string,
  running: boolean,
  atWar = false,
) {
  if (alerts.some(a => !seenAlerts.has(a.key))) play('sfx.ui.alert');
  seenAlerts = new Set(alerts.map(a => a.key));
  for (const n of log) {
    if (n.id <= lastNote) break;
    if (n.text.includes('was finished')) play('sfx.building.complete');
    else if (n.text.startsWith('Decree (')) play('sfx.ui.decree');
    else if (n.text.includes('convicted of theft')) play('sfx.crime');
    else if (n.text.includes('battle') || n.text.includes('raided')) play('sfx.battle');
  }
  lastNote = log[0]?.id ?? 0;
  if (!ctx) return;
  rain.gain.value = running && (weather === 'rain' || weather === 'storm') ? (weather === 'storm' ? 0.25 : 0.12) : 0;
  if (running && weather === 'clear' && Math.random() < 0.012) play('ambience.birds');
  tickMusic(atWar ? 'war' : weather === 'snow' ? 'winter' : 'peace', running);
}

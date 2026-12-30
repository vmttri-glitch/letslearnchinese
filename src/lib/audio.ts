let ctx: AudioContext | null = null;
function audio(): AudioContext | null {
  const Ctor = window.AudioContext || (window as any).webkitAudioContext;
  if (!Ctor) return null;
  ctx ??= new Ctor();
  if (ctx!.state === 'suspended') ctx!.resume().catch(() => {});
  return ctx;
}

type Note = [freq: number, at: number, length: number];
const TUNES: Record<string, { wave: OscillatorType; gain: number; notes: Note[] }> = {
  // Pentatonic scale, struck like a small gong or woodblock
  correct: { wave: 'triangle', gain: 0.14, notes: [[587, 0, 0.12], [880, 0.08, 0.25]] },
  wrong: { wave: 'square', gain: 0.05, notes: [[196, 0, 0.12], [147, 0.1, 0.22]] },
  click: { wave: 'triangle', gain: 0.08, notes: [[1175, 0, 0.05]] },
  hit: { wave: 'sawtooth', gain: 0.07, notes: [[110, 0, 0.18], [82, 0.03, 0.22]] },
  win: { wave: 'triangle', gain: 0.13, notes: [[587, 0, 0.2], [659, 0.12, 0.2], [880, 0.24, 0.2], [1175, 0.36, 0.6]] },
  lose: { wave: 'triangle', gain: 0.1, notes: [[440, 0, 0.25], [392, 0.2, 0.25], [294, 0.4, 0.5]] },
};

export function playSound(name: 'correct' | 'wrong' | 'click' | 'hit' | 'win' | 'lose') {
  try {
    const a = audio();
    if (!a) return;
    const tune = TUNES[name];
    for (const [freq, at, length] of tune.notes) {
      const osc = a.createOscillator();
      const gain = a.createGain();
      osc.type = tune.wave;
      osc.frequency.value = freq;
      gain.gain.setValueAtTime(tune.gain, a.currentTime + at);
      gain.gain.exponentialRampToValueAtTime(0.0001, a.currentTime + at + length);
      osc.connect(gain).connect(a.destination);
      osc.start(a.currentTime + at);
      osc.stop(a.currentTime + at + length);
    }
  } catch {
    /* sound is optional */
  }
}

const zhVoice = () => {
  const voices = window.speechSynthesis?.getVoices() ?? [];
  return voices.find((v) => /^zh[-_]CN/i.test(v.lang)) || voices.find((v) => /^zh/i.test(v.lang));
};
export const canSpeak = () => 'speechSynthesis' in window;

export function speak(text: string, rate = 0.85) {
  if (!canSpeak()) return;
  window.speechSynthesis.cancel();
  const u = new SpeechSynthesisUtterance(text);
  u.lang = 'zh-CN';
  u.rate = rate;
  const v = zhVoice();
  if (v) u.voice = v;
  window.speechSynthesis.speak(u);
}

/** Records the microphone and returns 16 kHz mono WAV, a format every browser can produce and Gemini accepts. */
export async function startRecording(): Promise<{ stop: () => Promise<Blob>; cancel: () => void }> {
  const stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true } });
  const recorder = new MediaRecorder(stream);
  const chunks: Blob[] = [];
  recorder.ondataavailable = (e) => e.data.size && chunks.push(e.data);
  recorder.start();
  const release = () => stream.getTracks().forEach((t) => t.stop());
  return {
    cancel: () => {
      if (recorder.state !== 'inactive') recorder.stop();
      release();
    },
    stop: () =>
      new Promise((resolve, reject) => {
        recorder.onstop = async () => {
          release();
          try {
            const raw = await new Blob(chunks, { type: recorder.mimeType }).arrayBuffer();
            const decoded = await audio()!.decodeAudioData(raw);
            const offline = new OfflineAudioContext(1, Math.max(1, Math.ceil(decoded.duration * 16000)), 16000);
            const src = offline.createBufferSource();
            src.buffer = decoded;
            src.connect(offline.destination);
            src.start();
            resolve(toWav((await offline.startRendering()).getChannelData(0), 16000));
          } catch (e) {
            reject(e);
          }
        };
        if (recorder.state === 'inactive') reject(new Error('Recorder already stopped'));
        else recorder.stop();
      }),
  };
}

function toWav(samples: Float32Array, rate: number) {
  const view = new DataView(new ArrayBuffer(44 + samples.length * 2));
  const text = (at: number, s: string) => [...s].forEach((c, i) => view.setUint8(at + i, c.charCodeAt(0)));
  text(0, 'RIFF');
  view.setUint32(4, 36 + samples.length * 2, true);
  text(8, 'WAVEfmt ');
  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true);
  view.setUint16(22, 1, true);
  view.setUint32(24, rate, true);
  view.setUint32(28, rate * 2, true);
  view.setUint16(32, 2, true);
  view.setUint16(34, 16, true);
  text(36, 'data');
  view.setUint32(40, samples.length * 2, true);
  samples.forEach((s, i) => view.setInt16(44 + i * 2, Math.max(-1, Math.min(1, s)) * 0x7fff, true));
  return new Blob([view], { type: 'audio/wav' });
}

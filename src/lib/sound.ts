let ctx: AudioContext | null = null;

function audio() {
  if (typeof window === "undefined") return null;
  if (!window.AudioContext) return null;
  try { if (!ctx) ctx = new AudioContext(); } catch { return null; }
  return ctx;
}

function tone(
  frequency: number,
  duration: number,
  type: OscillatorType,
  gainValue: number,
  when = 0,
) {
  const context = audio();
  if (!context) return;
  const osc = context.createOscillator();
  const gain = context.createGain();
  osc.type = type;
  osc.frequency.value = frequency;
  gain.gain.value = gainValue;
  osc.connect(gain);
  gain.connect(context.destination);
  const start = context.currentTime + when;
  osc.start(start);
  gain.gain.exponentialRampToValueAtTime(0.0001, start + duration);
  osc.stop(start + duration + 0.02);
}

export function playSound(
  kind: "select" | "good" | "bad" | "combo" | "chest" | "rank" | "win" | "hint",
  muted: boolean,
) {
  if (muted) return;
  const context = audio();
  if (!context) return;
  if (context.state === "suspended") void context.resume();

  if (kind === "hint") { tone(587, 0.19, "sine", 0.05); tone(784, 0.21, "sine", 0.05, 0.08); }
  if (kind === "select") tone(520, 0.06, "triangle", 0.04);
  if (kind === "good") {
    tone(660, 0.09, "sine", 0.06);
    tone(880, 0.12, "sine", 0.05, 0.07);
  }
  if (kind === "combo") {
    tone(740, 0.08, "sine", 0.045);
    tone(980, 0.1, "sine", 0.045, 0.06);
    tone(1240, 0.12, "triangle", 0.04, 0.12);
  }
  if (kind === "bad") { tone(294, 0.16, "sine", 0.045); tone(246, 0.21, "sine", 0.045, 0.09); }
  if (kind === "chest") {
    tone(420, 0.1, "triangle", 0.05);
    tone(640, 0.12, "triangle", 0.05, 0.08);
    tone(860, 0.16, "sine", 0.05, 0.16);
  }
  if (kind === "rank" || kind === "win") {
    tone(523, 0.1, "sine", 0.05);
    tone(659, 0.1, "sine", 0.05, 0.09);
    tone(784, 0.16, "sine", 0.06, 0.18);
  }
}

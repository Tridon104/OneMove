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

type GameCue="select"|"good"|"bad"|"combo"|"chest"|"rank"|"win"|"hint";
type PieceCue="tap"|"lift"|"move"|"capture"|"castle";
let nativePlayer:((sound:GameCue|PieceCue)=>void)|undefined;
export function registerGameAudio(play:(sound:GameCue|PieceCue)=>void){
  nativePlayer=play;
}
export function pieceSound(kind:PieceCue){
  nativePlayer?.(kind);
}
export function playSound(kind:GameCue,muted:boolean) {
  if (muted) return;
  if (nativePlayer) return nativePlayer(kind);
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
    tone(214, 0.12, "triangle", 0.04);
    tone(285, 0.12, "triangle", 0.04, 0.11);
    [523, 659, 784, 1047, 1318, 1568].forEach((note, i) => {
      tone(note, 0.38, "sine", 0.047 - i * 0.004, 0.22 + 0.085 * i);
    });
  }
  if (kind === "rank" || kind === "win") {
    tone(523, 0.1, "sine", 0.05);
    tone(659, 0.1, "sine", 0.05, 0.09);
    tone(784, 0.16, "sine", 0.06, 0.18);
  }
}

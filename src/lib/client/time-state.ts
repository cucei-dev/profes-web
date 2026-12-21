export type TimeListener = (idx: number) => void;

let current = 0;
let max = 0;
let playing = false;
let timer: number | undefined;
let timestamps: string[] = [];
const listeners = new Set<TimeListener>();

export function initTimeState(ts: string[], initial?: number) {
  timestamps = ts;
  max = Math.max(0, ts.length - 1);
  current = initial ?? max;
  emit();
  if (typeof window !== "undefined") {
    window.dispatchEvent(new CustomEvent("cuireg:time-init"));
  }
}

export function getTimestamps(): string[] {
  return timestamps;
}

export function currentIndex(): number {
  return current;
}

export function maxIndex(): number {
  return max;
}

export function isPlaying(): boolean {
  return playing;
}

export function setIndex(idx: number) {
  const next = Math.max(0, Math.min(max, Math.round(idx)));
  if (next === current) return;
  current = next;
  emit();
}

export function onTimeChange(fn: TimeListener): () => void {
  listeners.add(fn);
  fn(current);
  return () => listeners.delete(fn);
}

function emit() {
  for (const fn of listeners) fn(current);
}

/** Play: avanza cada `stepMs` hasta el final. */
export function play(stepMs = 400) {
  if (playing || max === 0) return;
  playing = true;
  emit();
  timer = window.setInterval(() => {
    if (current >= max) {
      pause();
      return;
    }
    current += 1;
    emit();
  }, stepMs);
}

export function pause() {
  if (!playing) return;
  playing = false;
  if (timer !== undefined) {
    window.clearInterval(timer);
    timer = undefined;
  }
  emit();
}

export function togglePlay(stepMs = 400) {
  if (playing) pause();
  else {
    if (current >= max) current = 0;
    play(stepMs);
  }
}

// A soft key "thock", made in the browser so there is no audio file to load.
let ctx, noise;
export const sound = { on: false };
export function thock(power = 1) {
  if (!sound.on) return;
  ctx ??= new AudioContext();
  ctx.resume();
  if (!noise) {
    noise = ctx.createBuffer(1, ctx.sampleRate * .08, ctx.sampleRate);
    const d = noise.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / d.length) ** 3;
  }
  const now = ctx.currentTime, out = ctx.createGain();
  out.gain.value = .22 * Math.min(1.2, power); out.connect(ctx.destination);
  const n = ctx.createBufferSource(), f = ctx.createBiquadFilter();
  n.buffer = noise; f.type = 'bandpass'; f.frequency.value = 1500 + Math.random() * 500; f.Q.value = .9;
  n.connect(f).connect(out); n.start(now);
  const o = ctx.createOscillator(), g = ctx.createGain();
  o.frequency.setValueAtTime(190 + Math.random() * 30, now); o.frequency.exponentialRampToValueAtTime(80, now + .07);
  g.gain.setValueAtTime(.9, now); g.gain.exponentialRampToValueAtTime(.001, now + .11);
  o.connect(g).connect(out); o.start(now); o.stop(now + .12);
}

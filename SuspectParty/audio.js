// Original chamber score. A muted piano ostinato and bowed fifths share a
// filtered delay. The score ducks under speech and never records microphone input.
let paw,
  ctx,
  music,
  fx,
  echo,
  bar = 0,
  phase = "home";
const volume = () => Number(localStorage.volume ?? 0.46) ** 2;
export function mix(next = phase) {
  phase = next;
  if (!ctx) return;
  music.gain.setTargetAtTime(
    localStorage.tune === "no" || ["home", "reveal"].includes(phase)
      ? 0
      : Number(localStorage.scoreVolume ?? localStorage.volume ?? 0.46) ** 2 *
          (["hint", "discuss"].includes(phase) ? 0.22 : 0.66),
    ctx.currentTime,
    0.25,
  );
  fx.gain.setTargetAtTime(volume(), ctx.currentTime, 0.025);
}
function note(bus, midi, at, len, level, type = "sine", detune = 0) {
  const o = ctx.createOscillator(),
    g = ctx.createGain(),
    t = ctx.currentTime + at;
  o.type = type;
  o.frequency.value = 440 * 2 ** ((midi - 69) / 12);
  o.detune.value = detune;
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(level, t + Math.min(len * 0.13, 0.26));
  g.gain.exponentialRampToValueAtTime(0.0001, t + len);
  o.connect(g);
  g.connect(bus);
  o.start(t);
  o.stop(t + len + 0.02);
}
function phrase() {
  if (ctx.state !== "running" || phase === "home" || document.hidden) return;
  const b = bar++ % 8,
    root = [38, 38, 34, 36, 38, 41, 34, 33][b];
  for (const cents of [-4, 4]) note(music, root, 0, 4, 0.17, "triangle", cents);
  note(music, root + 7, 0.15, 3, 0.085);
  const tension = ["vote", "reveal", "intro"].includes(phase);
  const melody = [
    [62, 69, 65],
    [64, 69, 60],
    [65, 62, 69],
    [67, 63, 60],
    [62, 74, 69],
    [65, 72, 67],
    [62, 65, 58],
    [61, 64, 69],
  ][b];
  melody.forEach((v, i) => {
    note(music, v, 0.24 + i * 0.75, 1.84, 0.11);
    note(music, v + 12, 0.24 + i * 0.75, 0.47, 0.026);
  });
  if (tension)
    for (let i = 0; i < 6; i++)
      note(music, root + 12, i * 0.5, 0.31, i % 2 ? 0.09 : 0.18, "triangle");
}
export function unlock() {
  if (!window.AudioContext) return;
  if (!ctx) {
    ctx = new AudioContext();
    fetch("/paw.wav")
      .then((r) => r.arrayBuffer())
      .then((buf) => ctx.decodeAudioData(buf))
      .then((clip) => (paw = clip))
      .catch(() => {});
    const main = ctx.createDynamicsCompressor();
    main.connect(ctx.destination);
    music = ctx.createGain();
    music.gain.value = 0;
    fx = ctx.createGain();
    music.connect(main);
    fx.connect(main);
    echo = ctx.createDelay();
    echo.delayTime.value = 0.34;
    const wet = ctx.createGain();
    wet.gain.value = 0.18;
    music.connect(echo);
    fx.connect(echo);
    echo.connect(wet);
    wet.connect(main);
    wet.connect(echo);
    mix();
    setInterval(phrase, 3000);
  }
  if (ctx.state === "suspended") ctx.resume();
}
export function cue(event) {
  if (!ctx) return;
  if (event === "landing" || event === "takeoff" || event?.startsWith("prop")) {
    if (!paw) return;
    const sample = ctx.createBufferSource(),
      gain = ctx.createGain();
    sample.buffer = paw;
    sample.playbackRate.value = event === "landing" ? 0.94 : 1.52;
    gain.gain.value = event === "landing" ? 1.5 : 0.64;
    if (event.startsWith("prop")) {
      const id = Number(event.slice(4));
      sample.playbackRate.value = [
        1, 1.31, 0.91, 1.65, 0.63, 2.4, 1.94, 0.76, 1.09,
      ][id];
      gain.gain.value = 1.3;
      if ([2, 4, 6].includes(id)) {
        const echo = ctx.createBufferSource();
        echo.buffer = paw;
        echo.playbackRate.value = sample.playbackRate.value * 1.35;
        echo.connect(gain);
        echo.start(ctx.currentTime + 0.094);
      }
    }
    sample.connect(gain);
    gain.connect(fx);
    sample.start();
    return;
  }
  if (event === "heart") {
    note(fx, 34, 0, 0.24, 0.67);
    note(fx, 31, 0.18, 0.21, 0.42);
    return;
  }
  if (event === "floor" || event === "rug") {
    note(
      fx,
      event === "floor" ? 47 : 39,
      0,
      0.104,
      event === "floor" ? 0.125 : 0.072,
      "triangle",
    );
    return;
  }
  if (event === "crackle") {
    note(fx, 63 + Math.random() * 22, 0, 0.033, 0.031, "sawtooth");
    return;
  }
  if (event === "clock") {
    note(fx, 78, 0, 0.046, 0.032, "triangle");
    return;
  }
  if (event === "caught") {
    for (let j = 0; j < 4; j++)
      note(fx, 43 - 5 * j, 0.09 * j, 2, 0.38, "triangle");
    return;
  }
  const score = {
    relief: [55, 62, 67],
    chime: [50, 62, 69, 74],
    door: [31, 38, 43, 50, 62],
    intro: [38, 45, 50, 53],
    role: [62, 69, 74],
    Impostor: [39, 38, 27],
    hint: [65, 70],
    vote: [45, 57, 64],
    mark: [73, 69],
    tick: [84],
    beam: [54, 66],
    verdict: [50, 49, 38],
    Zivilisten: [50, 57, 62, 65, 69, 74],
    discuss: [72, 65],
  };
  const short = ["tick", "beam", "mark"].includes(event);
  score[event]?.forEach((v, i) =>
    note(
      fx,
      v,
      i * (short ? 0.058 : 0.165),
      short ? 0.21 : 1.75,
      short ? 0.23 : 0.32,
      i % 2 ? "sine" : "triangle",
    ),
  );
}

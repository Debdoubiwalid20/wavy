(function () {
  const SR = 22050;
  const LOOP_SECONDS = 26;
  const URLS = new Map();

  const TRACKS = [
    { title: "Midnight Drive", artist: "Wavy Lab", album: "After Hours", genre: "Synthwave", hue: 268, hue2: 196, bpm: 96, wave: "tri", plays: 128400, notes: [57, 0, 60, 64, 69, 0, 64, 60, 55, 0, 59, 62, 67, 0, 62, 59] },
    { title: "Sunrise Loop", artist: "Wavy Lab", album: "Golden", genre: "Downtempo", hue: 28, hue2: 346, bpm: 112, wave: "sine", plays: 98450, notes: [60, 64, 67, 72, 67, 64, 60, 64, 62, 65, 69, 74, 69, 65, 62, 65] },
    { title: "Rabat Nights", artist: "Wavy Lab", album: "Medina", genre: "House", hue: 200, hue2: 260, bpm: 84, wave: "sine", plays: 76300, notes: [62, 0, 65, 0, 69, 0, 65, 0, 60, 0, 64, 0, 67, 0, 64, 0] },
    { title: "Pixel Dreams", artist: "Neon Souk", album: "Arcade", genre: "Electronic", hue: 140, hue2: 88, bpm: 128, wave: "square", plays: 151200, notes: [72, 0, 72, 76, 0, 79, 0, 76, 71, 0, 71, 74, 0, 77, 0, 74] },
    { title: "Chill Waves", artist: "Wavy Lab", album: "Salt", genre: "Lo-fi", hue: 320, hue2: 30, bpm: 72, wave: "sine", plays: 201800, notes: [64, 67, 71, 67, 62, 66, 69, 66, 60, 64, 67, 64, 59, 62, 66, 62] },
    { title: "Golden Hour", artist: "Aya Senhaji", album: "Dusk", genre: "Nu-jazz", hue: 48, hue2: 8, bpm: 104, wave: "tri", plays: 88420, notes: [65, 69, 72, 0, 70, 74, 77, 0, 67, 70, 74, 0, 64, 67, 72, 0] },
    { title: "Glass City", artist: "Neon Souk", album: "Arcade", genre: "Electronic", hue: 186, hue2: 128, bpm: 118, wave: "tri", plays: 64100, notes: [69, 0, 72, 0, 76, 0, 79, 76, 67, 0, 71, 0, 74, 0, 71, 67] },
    { title: "Slow Motion", artist: "Aya Senhaji", album: "Dusk", genre: "Nu-jazz", hue: 342, hue2: 272, bpm: 88, wave: "sine", plays: 112900, notes: [60, 63, 67, 70, 67, 63, 60, 63, 58, 62, 65, 69, 65, 62, 58, 62] }
  ];

  const midi = (m) => 440 * Math.pow(2, (m - 69) / 12);

  const osc = (ph, w) => {
    if (w === "square") return Math.sin(ph) >= 0 ? 1 : -1;
    if (w === "tri") return (2 / Math.PI) * Math.asin(Math.sin(ph));
    return Math.sin(ph);
  };

  function synth(t) {
    if (t.src) return t.src;
    if (URLS.has(t)) return URLS.get(t);

    const step = 60 / t.bpm / 2;
    const steps = Math.ceil(LOOP_SECONDS / step);
    const len = Math.floor(steps * step * SR);
    const mix = new Float32Array(len);
    const notes = t.notes && t.notes.length ? t.notes : [60];
    const root = notes.find((n) => n) || 60;

    const put = (i, dur, fn) => {
      const s0 = Math.floor(i * step * SR);
      const n = Math.min(Math.floor(dur * SR), len - s0);
      for (let j = 0; j < n; j++) mix[s0 + j] += fn(j / SR);
    };

    for (let i = 0; i < steps; i++) {
      const m = notes[i % notes.length];
      if (m) {
        put(i, step * 1.9, (x) => {
          const f = midi(m);
          const env = Math.min(1, x * 120) * Math.exp(-x * 3.3);
          return osc(2 * Math.PI * f * (1 + 0.0035 * Math.sin(x * 5.5)) * x, t.wave) * env * 0.17;
        });
        if (i % 2 === 0) {
          put(i, step * 1.9, (x) => {
            const env = Math.min(1, x * 120) * Math.exp(-x * 7);
            return Math.sin(2 * Math.PI * midi(m + 12) * x) * env * 0.04;
          });
        }
      }
      if (i % 4 === 0) {
        put(i, step * 4.5, (x) =>
          Math.sin(2 * Math.PI * midi(root - 24) * x) * Math.exp(-x * 1.3) * 0.26
        );
      }
      if (i % 8 === 0) {
        const chordRoot = root - 12;
        [0, 3, 7].forEach((iv) => {
          put(i, step * 7.8, (x) => {
            const f = midi(chordRoot + iv);
            const env = Math.min(1, x * 2.2) * Math.min(1, (step * 7.8 - x) * 4);
            return (Math.sin(2 * Math.PI * f * x) + 0.6 * Math.sin(2 * Math.PI * f * 1.004 * x)) * env * 0.024;
          });
        });
        put(i, 0.24, (x) => {
          const ph = 43 * x + (120 / 24) * (1 - Math.exp(-24 * x));
          return Math.sin(2 * Math.PI * ph) * Math.exp(-x * 17) * 0.5;
        });
      }
      if (i % 2 === 1) {
        put(i, 0.06, (x) => (Math.random() * 2 - 1) * Math.exp(-x * 80) * 0.05);
      }
    }

    const buf = new ArrayBuffer(44 + len * 2);
    const v = new DataView(buf);
    const str = (o, s) => {
      for (let k = 0; k < s.length; k++) v.setUint8(o + k, s.charCodeAt(k));
    };
    str(0, "RIFF"); v.setUint32(4, 36 + len * 2, true); str(8, "WAVEfmt ");
    v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, 1, true);
    v.setUint32(24, SR, true); v.setUint32(28, SR * 2, true); v.setUint16(32, 2, true); v.setUint16(34, 16, true);
    str(36, "data"); v.setUint32(40, len * 2, true);

    const out = new Int16Array(buf, 44);
    for (let i = 0; i < len; i++) out[i] = Math.tanh(mix[i] * 1.35) * 0.86 * 32767;

    const url = URL.createObjectURL(new Blob([buf], { type: "audio/wav" }));
    URLS.set(t, url);
    return url;
  }

  let AC = null;
  function tap(audio) {
    AC = AC || new (window.AudioContext || window.webkitAudioContext)();
    if (AC.state === "suspended") AC.resume();
    if (!audio.__an) {
      const src = AC.createMediaElementSource(audio);
      const an = AC.createAnalyser();
      an.fftSize = 512;
      an.smoothingTimeConstant = 0.8;
      src.connect(an);
      an.connect(AC.destination);
      audio.__an = an;
    }
    return audio.__an;
  }

  function createRing(canvas) {
    const ctx = canvas.getContext("2d");
    const N = 120;
    const levels = new Float32Array(N);
    let an = null;
    let data = null;
    let hue = 266;

    function draw() {
      requestAnimationFrame(draw);
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      const cw = canvas.clientWidth;
      const ch = canvas.clientHeight;
      if (!cw || !ch) return;
      if (canvas.width !== Math.round(cw * dpr) || canvas.height !== Math.round(ch * dpr)) {
        canvas.width = Math.round(cw * dpr);
        canvas.height = Math.round(ch * dpr);
      }
      const w = canvas.width;
      const h = canvas.height;
      ctx.clearRect(0, 0, w, h);
      if (an && data) an.getByteFrequencyData(data);

      const cx = w / 2;
      const cy = h / 2;
      const R = Math.min(w, h);
      const base = R * 0.383;
      const max = R * 0.492;
      const bw = Math.max(1.5, R * 0.0085);

      ctx.beginPath();
      ctx.arc(cx, cy, base, 0, Math.PI * 2);
      ctx.strokeStyle = `hsla(${hue}, 80%, 62%, 0.14)`;
      ctx.lineWidth = 1;
      ctx.stroke();

      for (let i = 0; i < N; i++) {
        const half = i < N / 2 ? i : N - 1 - i;
        const bin = Math.floor(Math.pow(half / (N / 2), 1.15) * 130) + 3;
        const raw = data ? data[Math.min(data.length - 1, bin)] / 255 : 0;
        const target = Math.min(1, Math.pow(raw, 0.6) * 1.2);
        levels[i] += (target - levels[i]) * 0.18;
        if (levels[i] < 0.012) continue;

        const a = -Math.PI / 2 + (i / N) * Math.PI * 2;
        const len = base + Math.pow(levels[i], 1.5) * (max - base);
        ctx.save();
        ctx.translate(cx, cy);
        ctx.rotate(a);
        ctx.fillStyle = `hsla(${hue + i * 1.4}, 92%, ${58 + levels[i] * 26}%, ${Math.min(1, 0.15 + levels[i] * 0.9)})`;
        ctx.beginPath();
        ctx.roundRect(base + 1, -bw / 2, Math.max(bw, len - base), bw, bw / 2);
        ctx.fill();
        ctx.restore();
      }
    }
    draw();

    return {
      setAnalyser(a) {
        an = a;
        data = a ? new Uint8Array(a.frequencyBinCount) : null;
      },
      setHue(v) {
        hue = v;
      }
    };
  }

  const fmt = (s) =>
    isFinite(s) ? Math.floor(s / 60) + ":" + String(Math.floor(s % 60)).padStart(2, "0") : "0:00";

  const esc = (s) =>
    String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));

  window.WAVY = { TRACKS, synth, tap, createRing, fmt, esc, LOOP_SECONDS };
})();

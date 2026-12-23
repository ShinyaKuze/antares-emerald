/* ==========================================================================
   Antares — "Jade Current" | EMERALD EDITION
   Coolant becomes peacock-emerald glass; a single lava filament and warm flashes are the heat exchange.
   A pure Canvas 2D, perspective-projected glass conduit study.

   The hero draws one continuous thought: a bundle of transparent liquid-
   cooling capillaries, bent in space, carrying a slow iridescent current.
   Geometry is defined in 3D and projected through a virtual camera; the
   pointer gently orbits the camera while scrolling eases the composition
   out of frame. No WebGL, no images, no third-party code.

   Art direction: glass detail and quiet iridescence (warm-paper fluid study)
   translated into the site's deep-ocean palette; soft fibre-optic motion
   and sparse glints from the navy light-field reference.
   ========================================================================== */
(function () {
  "use strict";

  var hero = document.querySelector("[data-hero]");
  var canvas = document.getElementById("hero-canvas");
  if (!hero || !canvas) return;

  var ctx = canvas.getContext("2d", { alpha: false });
  if (!ctx) return;

  var TAU = Math.PI * 2;
  var reduceQuery = window.matchMedia
    ? window.matchMedia("(prefers-reduced-motion: reduce)")
    : { matches: false };

  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
  function lerp(a, b, t) { return a + (b - a) * t; }
  function smooth(a, b, x) {
    var t = clamp((x - a) / (b - a), 0, 1);
    return t * t * (3 - 2 * t);
  }
  function rgba(c, a) { return "rgba(" + c[0] + "," + c[1] + "," + c[2] + "," + a + ")"; }
  function normalize(v) {
    var m = Math.sqrt(v[0] * v[0] + v[1] * v[1] + v[2] * v[2]) || 1;
    return [v[0] / m, v[1] / m, v[2] / m];
  }

  /* Deterministic pseudo-random stream keeps every load visually identical. */
  function seeded(seed) {
    var a = seed >>> 0;
    return function () {
      a = (a + 0x6D2B79F5) >>> 0;
      var t = a;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  var rnd = seeded(0xA17A2E5);

  /* ------------------------------------------------------------------------
     Geometry: a 3D spine, turned ribbon-wise around it
     ------------------------------------------------------------------------ */
  /* A single, long swell rather than a rollercoaster: one wide crest flows
     through a slow inflection into a shallow valley, with no tight reversals.
     The x/z spacing opens the turns out so the current reads as silk in air. */
  var SPINE = [
    [-6.35, -0.92, 3.10],
    [-4.95, -0.55, 2.20],
    [-3.55, 0.24, 1.30],
    [-2.15, 1.02, 0.55],
    [-0.80, 1.50, -0.05],
    [0.45, 1.48, -0.52],
    [1.55, 0.95, -0.52],
    [2.45, 0.13, -0.07],
    [3.15, -0.70, 0.48],
    [3.80, -1.09, 0.86],
    [4.55, -1.02, 0.80],
    [5.35, -0.56, 0.38],
    [6.15, 0.01, -0.12]
  ];

  /* Light-body / ice-core pair per capillary. Most stay in the cobalt-water
     family; two near-white and two faintly violet filaments add dispersion. */
  var FIBRES = [
    { c: [72, 193, 168], l: [204, 250, 235], r: 0.028 },   /* jade */
    { c: [45, 163, 145], l: [188, 244, 226], r: 0.050 },   /* peacock */
    { c: [124, 228, 201], l: [233, 253, 243], r: 0.022 },  /* sea-glass */
    { c: [79, 204, 182], l: [218, 252, 239], r: 0.044 },   /* aqua */
    { c: [35, 143, 130], l: [181, 237, 221], r: 0.066 },   /* deep peacock */
    { c: [96, 191, 173], l: [222, 250, 238], r: 0.029 },   /* tourmaline */
    { c: [255, 90, 31], l: [255, 214, 178], r: 0.041 },    /* LAVA return filament */
    { c: [118, 213, 185], l: [231, 252, 243], r: 0.020 },  /* pale malachite */
    { c: [52, 174, 152], l: [197, 246, 230], r: 0.055 },   /* emerald */
    { c: [101, 198, 190], l: [224, 251, 245], r: 0.031 },  /* blue agate */
    { c: [43, 150, 141], l: [178, 237, 225], r: 0.070 },   /* green lagoon */
    { c: [145, 227, 203], l: [239, 252, 246], r: 0.022 },  /* nacre mint */
    { c: [64, 177, 166], l: [202, 247, 237], r: 0.047 },   /* sea pine */
    { c: [86, 208, 180], l: [221, 251, 236], r: 0.028 },   /* jade light */
    { c: [38, 171, 159], l: [205, 250, 243], r: 0.060 },   /* teal current */
    { c: [126, 215, 188], l: [233, 250, 242], r: 0.024 }   /* celadon */
  ];
  var PULSE_COLOURS = [
    [255, 138, 92], [255, 90, 31], [255, 184, 145],
    [255, 110, 65], [255, 160, 114], [255, 221, 196]
  ];

  var SEG = 88;
  var HALF_WIDTH = 1.045;

  function catmull(points, t) {
    var n = points.length - 1;
    var s = clamp(t, 0, 1) * n;
    var i = Math.min(Math.floor(s), n - 1);
    var f = s - i;
    var p0 = points[Math.max(0, i - 1)];
    var p1 = points[i];
    var p2 = points[i + 1];
    var p3 = points[Math.min(n, i + 2)];
    var f2 = f * f, f3 = f2 * f;
    return [0, 1, 2].map(function (a) {
      return 0.5 * (2 * p1[a] + (-p0[a] + p2[a]) * f +
        (2 * p0[a] - 5 * p1[a] + 4 * p2[a] - p3[a]) * f2 +
        (-p0[a] + 3 * p1[a] - 3 * p2[a] + p3[a]) * f3);
    });
  }

  /* The spine's moving frame. N is the ribbon width axis and B gives it
     genuine depth, so the ribbon slowly twists as it travels. */
  var spineSamples = [];
  (function buildSpine() {
    for (var i = 0; i <= SEG; i++) {
      var u = i / SEG;
      var p = catmull(SPINE, u);
      var a = catmull(SPINE, Math.min(1, u + 0.004));
      var b = catmull(SPINE, Math.max(0, u - 0.004));
      var T = normalize([a[0] - b[0], a[1] - b[1], a[2] - b[2]]);
      var N = normalize([T[1], -T[0], 0]);                    // in the XY plane
      var B = normalize([
        T[1] * N[2] - T[2] * N[1],
        T[2] * N[0] - T[0] * N[2],
        T[0] * N[1] - T[1] * N[0]
      ]);
      var twist = 0.30 + 0.34 * Math.sin(u * TAU * 0.82 - 0.45);
      var ct = Math.cos(twist), st = Math.sin(twist);
      var W = normalize([
        N[0] * ct + B[0] * st,
        N[1] * ct + B[1] * st,
        N[2] * ct + B[2] * st
      ]);
      spineSamples.push({ p: p, W: W, twist: twist });
    }
  })();

  var tubes = FIBRES.map(function (fib, i) {
    var k = (i / (FIBRES.length - 1)) * 2 - 1;
    var jitter = (rnd() - 0.5) * 0.038;
    var path = spineSamples.map(function (s, j) {
      var u = j / SEG;
      /* Gather the capillaries at both tails so the ribbon arrives and leaves
         like a breath instead of a hard cut bundle. */
      var gather = 0.24 + 0.76 * Math.pow(Math.sin(Math.PI * u), 0.58);
      var off = (k * HALF_WIDTH + jitter + Math.sin(j * 0.11 + i * 1.3) * 0.006) * gather;
      var p = s.p;
      var lift = Math.cos(j / SEG * TAU) * 0.014;
      return [
        p[0] + s.W[0] * off,
        p[1] + s.W[1] * off + lift,
        p[2] + s.W[2] * off
      ];
    });
    var avgZ = path.reduce(function (sum, p) { return sum + p[2]; }, 0) / path.length;
    var pulses = [];
    var count = fib.r >= 0.04 ? 2 : 1;
    for (var q = 0; q < count; q++) {
      pulses.push({
        phase: (rnd() + q * 0.5) % 1,
        speed: 0.060 + rnd() * 0.036,
        length: 0.052 + rnd() * 0.042,
        colour: PULSE_COLOURS[(i + q * 3) % PULSE_COLOURS.length]
      });
    }
    return {
      i: i, k: k, radius: fib.r, colour: fib.c, light: fib.l,
      path: path, avgZ: avgZ, pulses: pulses, screen: null,
      flowAlpha: 0.72 + rnd() * 0.25
    };
  }).sort(function (a, b) { return b.avgZ - a.avgZ; });

  /* Small oxygen beads carried in the thicker capillaries. */
  var bubbles = [];
  (function seedBubbles() {
    for (var i = 0; i < 24; i++) {
      var host = 0;
      for (var tries = 0; tries < 8; tries++) {
        host = Math.floor(rnd() * tubes.length);
        if (tubes[host].radius > 0.035) break;
      }
      bubbles.push({
        host: host,
        phase: rnd(),
        speed: 0.022 + rnd() * 0.028,
        size: 0.10 + rnd() * 0.23,
        drift: (rnd() - 0.5) * 0.7
      });
    }
  })();

  /* ------------------------------------------------------------------------
     Viewport state
     ------------------------------------------------------------------------ */
  var w = 1440, h = 900, dpr = 1;
  var originX = 1000, originY = 400, px = 120;
  var bgCanvas = null, grainCanvas = null;
  var running = false, rafId = 0, lastNow = 0;
  var elapsed = 0;
  var heroVisible = true;
  var pointer = { tx: 0, ty: 0, x: 0, y: 0 };
  var scrollTarget = 0, scrollValue = 0;
  var staticTime = 8.4;

  function readScroll() {
    return clamp((window.scrollY || window.pageYOffset || 0) / Math.max(1, hero.offsetHeight), 0, 1);
  }

  function layout() {
    w = Math.max(1, Math.round(hero.clientWidth || window.innerWidth));
    h = Math.max(1, Math.round(hero.clientHeight || window.innerHeight));
    dpr = Math.min(window.devicePixelRatio || 1, w > 1600 ? 1.6 : 2);
    canvas.width = Math.round(w * dpr);
    canvas.height = Math.round(h * dpr);
    canvas.style.width = w + "px";
    canvas.style.height = h + "px";

    if (w <= 760) {
      px = 112 * (w / 640);
      originX = w * 0.60;
      originY = Math.max(152, Math.min(184, h * 0.2));
    } else if (w <= 1120) {
      px = 119 * Math.min(w / 1200, h / 1120);
      originX = w * 0.63;
      originY = h * 0.35;
    } else {
      px = 118 * Math.min(w / 1350, h / 800);
      originX = w * 0.715;
      originY = h * 0.455;
    }
    scrollValue = scrollTarget = readScroll();
    paintBackground();
    draw(elapsed, scrollValue);
  }

  /* ------------------------------------------------------------------------
     Static atmosphere: atmospheric depth, lens halo, dust. Painted once per
     resize; animation then only relights the glass and the flowing current.
     ------------------------------------------------------------------------ */
  function softPath(g, pts, width, colour) {
    g.beginPath();
    g.moveTo(pts[0][0] * w, pts[0][1] * h);
    for (var i = 1; i < pts.length - 1; i += 1) {
      var c = pts[i], n = pts[i + 1];
      var mx = (c[0] + n[0]) * 0.5, my = (c[1] + n[1]) * 0.5;
      g.quadraticCurveTo(c[0] * w, c[1] * h, mx * w, my * h);
    }
    var last = pts[pts.length - 1];
    g.lineTo(last[0] * w, last[1] * h);
    g.lineWidth = width;
    g.strokeStyle = colour;
    g.lineCap = "round";
    g.stroke();
  }

  function paintGrain() {
    var tile = document.createElement("canvas");
    tile.width = tile.height = 128;
    var tc = tile.getContext("2d");
    if (!tc) return null;
    var img = tc.createImageData(128, 128);
    var r = seeded(0x5EED);
    for (var i = 0; i < img.data.length; i += 4) {
      var v = Math.round(70 + r() * 110);
      img.data[i] = v; img.data[i + 1] = Math.min(255, v + 18); img.data[i + 2] = Math.min(255, v + 9);
      img.data[i + 3] = Math.round(18 + r() * 30);
    }
    tc.putImageData(img, 0, 0);
    try { return ctx.createPattern(tile, "repeat"); } catch (e) { return null; }
  }

  function paintBackground() {
    bgCanvas = document.createElement("canvas");
    bgCanvas.width = w; bgCanvas.height = h;
    var g = bgCanvas.getContext("2d");
    if (!g) return;

    g.fillStyle = "#0b4640";
    g.fillRect(0, 0, w, h);

    var base = g.createLinearGradient(0, 0, w, h);
    base.addColorStop(0, "#0b443f");
    base.addColorStop(0.45, "#0f524c");
    base.addColorStop(0.76, "#135f57");
    base.addColorStop(1, "#0b443f");
    g.fillStyle = base;
    g.fillRect(0, 0, w, h);

    var glow = function (x, y, rad, stops) {
      var rg = g.createRadialGradient(x * w, y * h, 0, x * w, y * h, rad * Math.max(w, h));
      stops.forEach(function (s) { rg.addColorStop(s[0], s[1]); });
      g.fillStyle = rg;
      g.fillRect(0, 0, w, h);
    };

    /* Peacock light well behind the glass; a mint bloom low in the frame. */
    glow(0.765, 0.43, 0.56, [
      [0, "rgba(25,112,103,0.38)"],
      [0.35, "rgba(20,92,85,0.24)"],
      [0.7, "rgba(15,74,67,0.06)"],
      [1, "rgba(12,62,56,0)"]
    ]);
    glow(0.60, 0.79, 0.38, [
      [0, "rgba(74,167,151,0.10)"],
      [0.5, "rgba(22,88,81,0.06)"],
      [1, "rgba(12,62,56,0)"]
    ]);
    glow(0.94, 0.16, 0.32, [
      [0, "rgba(30,126,116,0.18)"],
      [1, "rgba(12,62,56,0)"]
    ]);

    /* Out-of-focus light ribbons — a quiet aurora behind the hardware. */
    g.save();
    g.globalCompositeOperation = "lighter";
    var supportsFilter = "filter" in g;
    if (supportsFilter) g.filter = "blur(" + Math.round(Math.max(26, Math.min(w, h) * 0.048)) + "px)";
    var wide = Math.max(70, Math.min(w * 0.15, h * 0.21));
    softPath(g, [[0.47, 0.52], [0.58, 0.37], [0.69, 0.43], [0.80, 0.30], [0.94, 0.20]], wide, "rgba(32,134,120,0.18)");
    softPath(g, [[0.45, 0.72], [0.56, 0.56], [0.69, 0.69], [0.83, 0.54], [0.99, 0.43]], wide * 0.55, "rgba(85,190,170,0.065)");
    /* Whisper of lava heat at the far edge: warm, tiny, never a field. */
    softPath(g, [[0.74, 0.12], [0.82, 0.20], [0.92, 0.13], [1.02, 0.08]], wide * 0.55, "rgba(255,90,31,0.07)");
    if (supportsFilter) g.filter = "none";
    g.restore();

    /* A broad, translucent lens halo — the eye resting inside the current. */
    var hx = w * 0.785, hy = h * 0.405;
    var hr = Math.min(w, h) * 0.265;
    g.save();
    g.translate(hx, hy);
    g.rotate(-0.23);
    g.globalCompositeOperation = "lighter";
    var halo = g.createRadialGradient(0, 0, hr * 0.25, 0, 0, hr * 1.65);
    halo.addColorStop(0, "rgba(145,226,214,0.08)");
    halo.addColorStop(0.45, "rgba(126,216,205,0.055)");
    halo.addColorStop(1, "rgba(18,77,72,0)");
    g.fillStyle = halo;
    g.beginPath();
    g.ellipse(0, 0, hr * 1.65, hr * 1.2, 0, 0, TAU);
    g.fill();
    g.lineWidth = 1;
    g.strokeStyle = "rgba(193,238,229,0.11)";
    g.beginPath(); g.ellipse(0, 0, hr, hr * 0.70, 0, 0, TAU); g.stroke();
    g.strokeStyle = "rgba(181,235,224,0.06)";
    g.beginPath(); g.ellipse(0, 0, hr * 1.13, hr * 0.79, 0, 0, TAU); g.stroke();
    g.strokeStyle = "rgba(193,238,229,0.12)";
    g.lineWidth = 1;
    g.beginPath(); g.ellipse(0, 0, hr * 1.44, hr, 0, -0.8, 0.65); g.stroke();
    g.restore();

    /* Film-grain-free dust: tiny slow-lane light points in the distance. */
    var r = seeded(0xD057);
    g.save();
    g.globalCompositeOperation = "lighter";
    for (var i = 0; i < Math.round(140 * Math.min(1, w / 1000)); i++) {
      var x = (0.34 + r() * 0.70) * w;
      var y = (0.06 + r() * 0.88) * h;
      var rad = 0.45 + r() * 1.35;
      var alpha = (0.08 + r() * 0.28) * smooth(0.25, 0.6, x / w);
      g.fillStyle = "rgba(" + (132 + Math.floor(r() * 78)) + "," + (217 + Math.floor(r() * 28)) + "," + (194 + Math.floor(r() * 38)) + "," + alpha + ")";
      g.beginPath(); g.arc(x, y, rad, 0, TAU); g.fill();
    }
    /* A handful of larger, softer bokeh discs. */
    for (var k = 0; k < 11; k++) {
      var bx = (0.47 + r() * 0.57) * w;
      var by = (0.12 + r() * 0.72) * h;
      var br = 5 + r() * 17;
      var bg = g.createRadialGradient(bx, by, 0, bx, by, br);
      bg.addColorStop(0, "rgba(168,232,220,0.075)");
      bg.addColorStop(0.65, "rgba(156,229,216,0.035)");
      bg.addColorStop(1, "rgba(116,201,193,0)");
      g.fillStyle = bg; g.fillRect(bx - br, by - br, br * 2, br * 2);
    }
    g.restore();

    if (!grainPattern) grainPattern = paintGrain();
    if (grainPattern) {
      g.save();
      g.globalCompositeOperation = "overlay";
      g.globalAlpha = 0.48;
      g.fillStyle = grainPattern;
      g.fillRect(0, 0, w, h);
      g.restore();
    }

    /* A baked right-side fade keeps the glass from leaking into the copy. */
    if (w > 760) {
      var side = g.createLinearGradient(w * 0.275, 0, w * 0.475, 0);
      side.addColorStop(0, "rgba(18,77,72,0.92)");
      side.addColorStop(0.52, "rgba(18,77,72,0.60)");
      side.addColorStop(0.84, "rgba(18,77,72,0.16)");
      side.addColorStop(1, "rgba(18,77,72,0)");
      g.fillStyle = side;
      g.fillRect(0, 0, w * 0.49, h);
    }
    var low = g.createLinearGradient(0, h * 0.70, 0, h);
    low.addColorStop(0, "rgba(18,77,72,0)");
    low.addColorStop(1, "rgba(18,77,72,0.58)");
    g.fillStyle = low;
    g.fillRect(0, h * 0.70, w, h * 0.30);
  }
  var grainPattern = null;

  /* ------------------------------------------------------------------------
     Per-frame projection and painting
     ------------------------------------------------------------------------ */
  function projectAll(time, scrollN) {
    var yaw = pointer.x * 0.105 + Math.sin(time * 0.125) * 0.023 +
      Math.sin(time * 0.052 + 0.8) * 0.008 + scrollN * 0.030;
    var pitch = pointer.y * 0.048 + Math.sin(time * 0.091 + 1.25) * 0.011 + scrollN * 0.018;
    var cy = Math.cos(yaw), sy = Math.sin(yaw);
    var cp = Math.cos(pitch), sp = Math.sin(pitch);
    var depth = Math.min(1, w / 1000);
    var ox = originX + pointer.x * 26 * depth + Math.sin(time * 0.073) * 4 * depth;
    var oy = originY + pointer.y * 15 - scrollN * 66 + Math.sin(time * 0.105 + 0.5) * 3;
    var all = [];

    for (var ti = 0; ti < tubes.length; ti++) {
      var tube = tubes[ti];
      var arr = tube.screen || (tube.screen = new Array(SEG + 1));
      var zsum = 0;
      for (var j = 0; j <= SEG; j++) {
        var p = tube.path[j];
        var u = j / SEG;
        var swell = Math.sin(Math.PI * u);
        /* Two slow, out-of-phase harmonics let the whole ribbon breathe like a
           silk sheet in still air. They move every capillary together, so the
           bundle keeps its weave while the silhouette stays soft. */
        var breath = (Math.sin(time * 0.29 + u * 4.6) * 0.055 +
          Math.sin(time * 0.17 + 1.6 - u * 2.2) * 0.035) * swell;
        var depthWave = Math.cos(time * 0.22 + u * 3.2) * 0.05 * swell;
        var xw = p[0], yw = p[1] + breath, zw = p[2] + depthWave;
        var x1 = xw * cy + zw * sy;
        var z1 = -xw * sy + zw * cy;
        var y1 = yw * cp - z1 * sp;
        var z2 = yw * sp + z1 * cp;
        var k = 6.5 / (6.5 + z2);
        zsum += z2;
        arr[j] = [ox + x1 * px * k, oy - y1 * px * k, k, z2];
      }
      all.push({ tube: tube, arr: arr, depth: zsum / (SEG + 1) });
    }
    all.sort(function (a, b) { return b.depth - a.depth; });
    return all;
  }

  function smoothPath(g, arr, side, amount) {
    /* trace one boundary of the projected ribbon */
    g.beginPath();
    for (var j = 0; j <= SEG; j++) {
      var p = arr[j];
      var a = arr[Math.max(0, j - 1)], b = arr[Math.min(SEG, j + 1)];
      var tx = b[0] - a[0], ty = b[1] - a[1];
      var len = Math.sqrt(tx * tx + ty * ty) || 1;
      var nx = -ty / len, ny = tx / len;
      var half = tubesHalf[j];
      var x = p[0] + nx * half * side * amount;
      var y = p[1] + ny * half * side * amount;
      if (j === 0) g.moveTo(x, y); else g.lineTo(x, y);
    }
  }
  var tubesHalf = new Array(SEG + 1);

  function drawTube(tube, arr, time) {
    var j, p, a;
    var avgK = 0;
    for (j = 0; j <= SEG; j++) {
      avgK += arr[j][2];
      tubesHalf[j] = tube.radius * px * arr[j][2];
    }
    avgK /= SEG + 1;

    var first = arr[0], last = arr[SEG];
    var grad = ctx.createLinearGradient(first[0], first[1], last[0], last[1]);
    grad.addColorStop(0, rgba(tube.colour, 0.03));
    grad.addColorStop(0.2, rgba(tube.colour, 0.11));
    grad.addColorStop(0.52, rgba(tube.light, 0.16));
    grad.addColorStop(0.8, rgba(tube.colour, 0.10));
    grad.addColorStop(1, rgba(tube.colour, 0.025));

    /* glass body — a translucent, depth-scaled ribbon */
    ctx.beginPath();
    for (j = 0; j <= SEG; j++) {
      var q = arr[j];
      var ap = arr[Math.max(0, j - 1)], bp = arr[Math.min(SEG, j + 1)];
      var ttx = bp[0] - ap[0], tty = bp[1] - ap[1];
      var ll = Math.sqrt(ttx * ttx + tty * tty) || 1;
      var nnx = -tty / ll, nny = ttx / ll;
      var hh = tubesHalf[j];
      if (j === 0) ctx.moveTo(q[0] - nnx * hh, q[1] - nny * hh);
      else ctx.lineTo(q[0] - nnx * hh, q[1] - nny * hh);
    }
    for (j = SEG; j >= 0; j--) {
      var qq = arr[j];
      var aq = arr[Math.max(0, j - 1)], bq = arr[Math.min(SEG, j + 1)];
      var tqx = bq[0] - aq[0], tqy = bq[1] - aq[1];
      var lq = Math.sqrt(tqx * tqx + tqy * tqy) || 1;
      var nxq = -tqy / lq, nyq = tqx / lq;
      var hq = tubesHalf[j];
      ctx.lineTo(qq[0] + nxq * hq, qq[1] + nyq * hq);
    }
    ctx.closePath();
    ctx.fillStyle = grad;
    ctx.fill();

    /* bloom: a wide, almost invisible stroke built from the spine path */
    ctx.save();
    ctx.globalCompositeOperation = "lighter";
    ctx.lineCap = "round"; ctx.lineJoin = "round";
    ctx.beginPath();
    for (j = 0; j <= SEG; j++) { if (j === 0) ctx.moveTo(arr[j][0], arr[j][1]); else ctx.lineTo(arr[j][0], arr[j][1]); }
    ctx.strokeStyle = rgba(tube.colour, 0.055);
    ctx.lineWidth = 3.4 * avgK * (2 * tube.radius * px);
    ctx.stroke();

    /* inner body gleam (centre-line, soft) */
    ctx.strokeStyle = rgba(tube.light, 0.075);
    ctx.lineWidth = 0.95 * avgK * (2 * tube.radius * px);
    ctx.stroke();
    ctx.restore();

    /* fluted edges — an upper specular rim, a cool lower rim, a fine
       dispersion line just outside the upper rim */
    ctx.save();
    ctx.lineCap = "round"; ctx.lineJoin = "round";
    smoothPath(ctx, arr, -1, 0.995);
    ctx.strokeStyle = rgba(tube.light, 0.56);
    ctx.lineWidth = Math.max(0.62, Math.min(1.25, px * 0.0082));
    ctx.stroke();

    smoothPath(ctx, arr, 1, 0.995);
    ctx.strokeStyle = rgba(tube.colour, 0.33);
    ctx.lineWidth = Math.max(0.55, Math.min(1.15, px * 0.0072));
    ctx.stroke();

    ctx.globalCompositeOperation = "lighter";
    smoothPath(ctx, arr, -1, 1.095);
    ctx.strokeStyle = "rgba(204,241,233,0.15)";
    ctx.lineWidth = 0.7;
    ctx.stroke();
    smoothPath(ctx, arr, 1, 1.10);
    ctx.strokeStyle = "rgba(175,234,222,0.20)";
    ctx.lineWidth = 0.7;
    ctx.stroke();
    ctx.restore();

    /* a long inner reflection — makes the ribbon read as round glass, not wire */
    ctx.save();
    ctx.globalCompositeOperation = "lighter";
    ctx.beginPath();
    for (j = 0; j <= SEG; j++) {
      var rr = arr[j];
      var ar = arr[Math.max(0, j - 1)], br = arr[Math.min(SEG, j + 1)];
      var trx = br[0] - ar[0], try_ = br[1] - ar[1];
      var lr = Math.sqrt(trx * trx + try_ * try_) || 1;
      var nrx = -try_ / lr, nry = trx / lr;
      var hr = tubesHalf[j] * 0.35;
      var ex = rr[0] + nrx * hr, ey = rr[1] + nry * hr;
      if (j === 0) ctx.moveTo(ex, ey); else ctx.lineTo(ex, ey);
    }
    ctx.strokeStyle = rgba(tube.light, 0.19);
    ctx.lineWidth = Math.max(0.55, Math.min(1.1, px * 0.007));
    ctx.stroke();
    ctx.restore();
  }

  function pointOnTube(arr, u) {
    var f = clamp(u, 0, 1) * SEG;
    var i = Math.min(SEG - 1, Math.floor(f));
    var frac = f - i;
    var a = arr[i], b = arr[i + 1];
    return [lerp(a[0], b[0], frac), lerp(a[1], b[1], frac), lerp(a[2], b[2], frac)];
  }

  function drawPulse(tube, arr, pulse, time) {
    var head = (pulse.phase + time * pulse.speed) % 1;
    var tail = head - pulse.length;
    if (tail < 0) tail = 0;
    /* Ease each current in and out at the ends of the ribbon. Without this,
       a pulse that reached u=1 would jump back to u=0 at full brightness. */
    var presence = smooth(0.0, 0.11, head) * (1 - smooth(0.86, 1.0, head));
    if (presence < 0.002) return;
    var start = pointOnTube(arr, tail);
    var end = pointOnTube(arr, head);
    var steps = 22;
    ctx.save();
    ctx.globalCompositeOperation = "lighter";
    ctx.globalAlpha = presence;
    ctx.lineCap = "round"; ctx.lineJoin = "round";

    for (var layer = 0; layer < 2; layer++) {
      var grad = ctx.createLinearGradient(start[0], start[1], end[0], end[1]);
      grad.addColorStop(0, rgba(pulse.colour, 0));
      grad.addColorStop(0.45, rgba(pulse.colour, layer === 0 ? 0.055 : 0.15));
      grad.addColorStop(0.84, rgba(pulse.colour, layer === 0 ? 0.19 : 0.62));
      grad.addColorStop(1, rgba(pulse.colour, layer === 0 ? 0.07 : 0.18));
      ctx.beginPath();
      for (var s = 0; s <= steps; s++) {
        var q = pointOnTube(arr, lerp(tail, head, s / steps));
        if (s === 0) ctx.moveTo(q[0], q[1]); else ctx.lineTo(q[0], q[1]);
      }
      ctx.strokeStyle = grad;
      ctx.lineWidth = layer === 0
        ? Math.max(4, tube.radius * px * end[2] * 4.1)
        : Math.max(1.2, tube.radius * px * end[2] * 1.18);
      ctx.stroke();
    }

    /* leading glint: a tiny radial sprite, cheap and soft */
    var hs = Math.max(6, Math.min(46, tube.radius * px * end[2] * 8.8));
    var gg = ctx.createRadialGradient(end[0], end[1], 0, end[0], end[1], hs);
    gg.addColorStop(0, rgba(pulse.colour, 0.82));
    gg.addColorStop(0.18, rgba(pulse.colour, 0.46));
    gg.addColorStop(0.48, rgba(tube.colour, 0.16));
    gg.addColorStop(1, rgba(tube.colour, 0));
    ctx.fillStyle = gg;
    ctx.beginPath(); ctx.arc(end[0], end[1], hs, 0, TAU); ctx.fill();
    ctx.restore();
  }

  function drawBubbles(time, all) {
    ctx.save();
    for (var i = 0; i < bubbles.length; i++) {
      var b = bubbles[i];
      var tube = all.filter(function (item) { return item.tube.i === b.host; })[0];
      if (!tube) continue;
      var arr = tube.arr;
      var u = (b.phase + time * b.speed) % 1;
      var q = pointOnTube(arr, u);
      var presence = smooth(0, 0.06, u) * (1 - smooth(0.94, 1, u));
      if (presence < 0.002) continue;
      ctx.globalAlpha = presence;
      var rad = clamp(tube.tube.radius * px * q[2] * b.size, 1.1, 4.6);
      ctx.globalCompositeOperation = "lighter";
      ctx.beginPath();
      ctx.arc(q[0], q[1], rad, 0, TAU);
      ctx.fillStyle = "rgba(209,243,235,0.08)";
      ctx.fill();
      ctx.strokeStyle = "rgba(230,248,244,0.47)";
      ctx.lineWidth = 0.72;
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(q[0] - rad * 0.28, q[1] - rad * 0.30, Math.max(0.45, rad * 0.2), 0, TAU);
      ctx.fillStyle = "rgba(248,250,249,0.78)";
      ctx.fill();
    }
    ctx.restore();
  }

  function draw(time, scrollOverride) {
    if (!w || !h) return;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.globalAlpha = 1;
    ctx.globalCompositeOperation = "source-over";
    if (bgCanvas) ctx.drawImage(bgCanvas, 0, 0, w, h);

    var scrollN = typeof scrollOverride === "number" ? scrollOverride : readScroll();
    var all = projectAll(time, scrollN);

    ctx.globalCompositeOperation = "source-over";
    for (var i = 0; i < all.length; i++) {
      drawTube(all[i].tube, all[i].arr, time);
    }
    drawBubbles(time, all);

    for (var j = 0; j < all.length; j++) {
      var item = all[j];
      for (var p = 0; p < item.tube.pulses.length; p++) {
        drawPulse(item.tube, item.arr, item.tube.pulses[p], time);
      }
    }

    /* Composition light: text-side shade + a grounded lower vignette. On small
       screens the shade deepens downward so the headline stays crisp. */
    ctx.globalCompositeOperation = "source-over";
    if (w > 1120) {
      var v = ctx.createLinearGradient(0, 0, w * 0.72, 0);
      v.addColorStop(0, "rgba(18,77,72,0.88)");
      v.addColorStop(0.40, "rgba(18,77,72,0.62)");
      v.addColorStop(0.72, "rgba(18,77,72,0.44)");
      v.addColorStop(0.90, "rgba(18,77,72,0.24)");
      v.addColorStop(1, "rgba(18,77,72,0)");
      ctx.fillStyle = v; ctx.fillRect(0, 0, w * 0.72, h);
    } else if (w > 760) {
      var vt = ctx.createLinearGradient(0, h * 0.18, 0, h * 0.74);
      vt.addColorStop(0, "rgba(18,77,72,0)");
      vt.addColorStop(0.18, "rgba(18,77,72,0.12)");
      vt.addColorStop(0.36, "rgba(18,77,72,0.50)");
      vt.addColorStop(0.56, "rgba(18,77,72,0.80)");
      vt.addColorStop(0.78, "rgba(18,77,72,0.92)");
      vt.addColorStop(1, "rgba(18,77,72,0.95)");
      ctx.fillStyle = vt; ctx.fillRect(0, 0, w, h);
    } else {
      var vm = ctx.createLinearGradient(0, h * 0.095, 0, h * 0.38);
      vm.addColorStop(0, "rgba(18,77,72,0)");
      vm.addColorStop(0.26, "rgba(18,77,72,0.28)");
      vm.addColorStop(0.55, "rgba(18,77,72,0.72)");
      vm.addColorStop(0.78, "rgba(18,77,72,0.90)");
      vm.addColorStop(1, "rgba(18,77,72,0.94)");
      ctx.fillStyle = vm; ctx.fillRect(0, 0, w, h);
    }
    var bottom = ctx.createLinearGradient(0, h * 0.68, 0, h);
    bottom.addColorStop(0, "rgba(18,77,72,0)");
    bottom.addColorStop(1, "rgba(18,77,72,0.46)");
    ctx.fillStyle = bottom; ctx.fillRect(0, h * 0.68, w, h * 0.32);
  }

  /* ------------------------------------------------------------------------
     Lifecycle: pause offscreen / in background tabs, honour reduced motion
     ------------------------------------------------------------------------ */
  function frame(now) {
    if (!running) return;
    if (!lastNow) lastNow = now;
    var dt = Math.min(0.05, (now - lastNow) / 1000);
    lastNow = now;
    elapsed += dt;

    /* Softer, longer camera easing. The pointer still leads, but the ribbon
       settles over a breath instead of snapping after every cursor move. */
    var ease = 1 - Math.exp(-dt * 3.4);
    pointer.x += (pointer.tx - pointer.x) * ease;
    pointer.y += (pointer.ty - pointer.y) * ease;

    scrollTarget = readScroll();
    scrollValue += (scrollTarget - scrollValue) * (1 - Math.exp(-dt * 6.0));

    draw(elapsed, scrollValue);
    rafId = window.requestAnimationFrame(frame);
  }

  function start() {
    if (running || reduceQuery.matches) return;
    running = true;
    lastNow = 0;
    rafId = window.requestAnimationFrame(frame);
  }
  function stop() {
    running = false;
    if (rafId) window.cancelAnimationFrame(rafId);
    rafId = 0;
  }
  function updatePlayback() {
    if (reduceQuery.matches) {
      stop();
      pointer.x = pointer.y = 0;
      scrollValue = scrollTarget = readScroll();
      draw(staticTime, scrollValue);
    } else if (heroVisible && !document.hidden) {
      start();
    } else {
      stop();
    }
  }

  function onPointer(e) {
    if (reduceQuery.matches) return;
    var r = hero.getBoundingClientRect();
    pointer.tx = clamp(((e.clientX - r.left) / r.width - 0.5) * 2, -1, 1);
    pointer.ty = clamp(((e.clientY - r.top) / r.height - 0.5) * 2, -1, 1);
  }
  function onPointerLeave() { pointer.tx = 0; pointer.ty = 0; }

  hero.addEventListener("pointermove", onPointer, { passive: true });
  hero.addEventListener("pointerleave", onPointerLeave, { passive: true });
  hero.addEventListener("pointercancel", onPointerLeave, { passive: true });
  window.addEventListener("scroll", function () {
    if (reduceQuery.matches) {
      scrollValue = scrollTarget = readScroll();
      draw(staticTime, scrollValue);
    }
  }, { passive: true });
  document.addEventListener("visibilitychange", updatePlayback);
  if (reduceQuery.addEventListener) reduceQuery.addEventListener("change", updatePlayback);
  else if (reduceQuery.addListener) reduceQuery.addListener(updatePlayback);

  if ("IntersectionObserver" in window) {
    new IntersectionObserver(function (entries) {
      heroVisible = entries[0] ? entries[0].isIntersecting : true;
      updatePlayback();
    }, { threshold: 0.01 }).observe(hero);
  }

  var resizeTimer = 0;
  function onResize() {
    window.clearTimeout(resizeTimer);
    resizeTimer = window.setTimeout(function () {
      layout();
      updatePlayback();
    }, 80);
  }
  window.addEventListener("resize", onResize, { passive: true });
  if ("ResizeObserver" in window) {
    var ro = new ResizeObserver(function () {
      if (Math.abs((hero.clientWidth || 0) - w) > 1 || Math.abs((hero.clientHeight || 0) - h) > 1) onResize();
    });
    ro.observe(hero);
  }

  /* double rAF avoids Safari's first-layout zero-height frame */
  window.requestAnimationFrame(function () {
    layout();
    updatePlayback();
  });
})();

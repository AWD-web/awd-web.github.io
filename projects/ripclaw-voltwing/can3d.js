/* The can in real 3D (three.js r128). One lathe-turned aluminium body, two printed labels.
   The change from RIPCLAW to VOLTWING is a wipe between the labels inside the shader.
   Everything is drawn in code: no image files. If WebGL is missing, index.html keeps its SVG can. */
window.Can3D = (() => {
  'use strict';
  const LW = 471, LH = 500, PX = 2048;          // label art box and texture size
  const H = 6.4;                                // can height when the radius is 1
  const Y0 = .1, Y1 = H - .3;                   // printed part of the wall
  const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
  const lerp = (a, b, t) => a + (b - a) * t;
  const rng = s => () => { s |= 0; s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };

  /* ---------- label art: colour canvas + material canvas (R glow, G roughness, B metalness) ---------- */
  const board = () => {
    const c = document.createElement('canvas'); c.width = c.height = PX;
    const x = c.getContext('2d'); x.scale(PX / LW, PX / LH); return x;
  };
  const text = (x, s, px, py, font, fill, o = {}) => {
    x.save(); x.translate(px, py); if (o.rot) x.rotate(o.rot);
    x.font = font; x.textAlign = o.align || 'center'; x.fillStyle = fill;
    if ('letterSpacing' in x) x.letterSpacing = (o.ls || 0) + 'px';
    if (o.stroke) { x.lineJoin = 'round'; x.lineWidth = o.sw; x.strokeStyle = o.stroke; x.strokeText(s, 0, 0); }
    x.fillText(s, 0, 0); x.restore();
  };
  const both = (a, b, fa, fb, draw) => { draw(a, fa); draw(b, fb); };

  function slash(r, x0, y0, x1, y1, w) {
    const N = 34, dx = x1 - x0, dy = y1 - y0, len = Math.hypot(dx, dy), nx = -dy / len, ny = dx / len, L = [], R = [];
    for (let i = 0; i <= N; i++) {
      const t = i / N, bow = Math.sin(Math.PI * t) * 9, px = x0 + dx * t + nx * bow, py = y0 + dy * t + ny * bow;
      const ww = w * Math.pow(Math.sin(Math.PI * Math.min(.985, t * .94 + .03)), .6);
      const j = i % 2 ? 3.6 : 1;
      L.push([px + nx * (ww + r() * j), py + ny * (ww + r() * j)]); R.push([px - nx * (ww * .6 + r() * j), py - ny * (ww * .6 + r() * j)]);
    }
    const p = new Path2D(); L.concat(R.reverse()).forEach((q, i) => i ? p.lineTo(q[0], q[1]) : p.moveTo(q[0], q[1])); p.closePath(); return p;
  }

  function ripArt(a, m, colour, flavour) {
    const r = rng(7);
    a.fillStyle = '#08090a'; a.fillRect(0, 0, LW, LH);
    m.fillStyle = 'rgb(0,118,96)'; m.fillRect(0, 0, LW, LH);           // satin black
    // scale pattern: gloss on satin, seen only when light slides over it
    for (let j = 0; j < 46; j++) for (let i = 0; i < 44; i++) {
      const cx = i * (LW / 44) + (j % 2 ? LW / 88 : 0), cy = j * 11;
      for (const q of [cx, cx - LW]) {
        a.fillStyle = '#0d0f0e'; m.fillStyle = 'rgb(0,72,120)';
        for (const c of [a, m]) { c.beginPath(); c.moveTo(q, cy - 5); c.lineTo(q + 4.6, cy); c.lineTo(q, cy + 5); c.lineTo(q - 4.6, cy); c.fill(); }
      }
    }
    // torn slashes: dark burr, bright metal edge, glowing core
    const S = [[146, 150, 236, 372, 8], [178, 122, 288, 392, 12.5], [220, 128, 318, 366, 9.5], [262, 150, 334, 318, 6]].map(c => slash(r, ...c));
    a.save(); a.shadowColor = colour; a.shadowBlur = 90; a.fillStyle = colour; S.forEach(p => a.fill(p)); a.restore();
    a.lineJoin = 'miter';
    S.forEach(p => {
      a.strokeStyle = '#020303'; a.lineWidth = 5; a.stroke(p); a.strokeStyle = '#c9d2c6'; a.lineWidth = 1.5; a.stroke(p);
      m.strokeStyle = 'rgb(0,60,255)'; m.lineWidth = 2; m.stroke(p);
      const g = a.createLinearGradient(150, 120, 320, 390); g.addColorStop(0, '#ffffff'); g.addColorStop(.1, colour); g.addColorStop(1, colour);
      a.fillStyle = g; a.fill(p); a.fillStyle = 'rgba(0,0,0,.3)'; a.fill(p); m.fillStyle = 'rgb(230,110,0)'; m.fill(p);
      a.save(); a.clip(p); a.globalAlpha = .28; a.strokeStyle = '#000'; a.lineWidth = .8;
      for (let i = 0; i < 26; i++) { const o = i * 9; a.beginPath(); a.moveTo(120 + o, 110); a.lineTo(200 + o, 400); a.stroke(); } a.restore();
    });
    const A = 'Anton, Impact, sans-serif', B = 'Archivo, Arial, sans-serif';
    both(a, m, '#f4f7f0', 'rgb(24,60,150)', (x, f) => text(x, 'RIPCLAW', 235, 108, `37px ${A}`, f, { ls: 1.5 }));
    both(a, m, '#f4f7f0', 'rgb(16,60,120)', (x, f) => text(x, 'ENERGY', 238, 424, `800 15px ${B}`, f, { ls: 7 }));
    both(a, m, colour, 'rgb(120,70,20)', (x, f) => text(x, `${flavour.toUpperCase()} · 500 ML`, 236, 442, `800 8px ${B}`, f, { ls: 1.6 }));
    // back of the can
    both(a, m, colour, 'rgb(150,70,20)', (x, f) => text(x, 'RIPCLAW', 424, 402, `70px ${A}`, f, { rot: -Math.PI / 2, align: 'left', ls: 2 }));
    a.strokeStyle = 'rgba(244,247,240,.4)'; a.lineWidth = .8; a.strokeRect(24, 150, 82, 176);
    text(a, 'NUTRITION', 30, 166, `800 9px ${B}`, '#f4f7f0', { align: 'left', ls: 1 });
    [['Volume', '500 ml'], ['Caffeine', '160 mg'], ['Sugar', '0 g'], ['Taurine', '2000 mg'], ['Vitamin B6', '7 mg'], ['Energy', '15 kcal']].forEach((q, i) => {
      const y = 186 + i * 16; a.fillStyle = 'rgba(244,247,240,.25)'; a.fillRect(30, y + 4, 70, .6);
      text(a, q[0], 30, y, `600 7px ${B}`, '#b9c0b4', { align: 'left' }); text(a, q[1], 100, y, `700 7px ${B}`, '#f4f7f0', { align: 'right' });
    });
    a.fillStyle = '#f4f7f0'; a.fillRect(28, 344, 74, 44); a.fillStyle = '#08090a';
    for (let i = 0, q = 33; q < 97; i++) { const w = [1, 2, 1, 3, 1.5][i % 5]; a.fillRect(q, 348, w, 36); q += w + [1.4, 1, 2][i % 3]; }
  }

  function voltArt(a, m) {
    // brushed silver above, deep blue below, the seam is one lightning line round the can
    a.fillStyle = '#d4dae4'; a.fillRect(0, 0, LW, LH); m.fillStyle = 'rgb(0,74,255)'; m.fillRect(0, 0, LW, LH);
    const r = rng(3);
    for (let i = 0; i < 900; i++) { a.fillStyle = `rgba(${r() < .5 ? '255,255,255' : '90,105,130'},${r() * .1})`; a.fillRect(0, r() * LH, LW, .5); }
    const seam = dy => { const p = new Path2D(); p.moveTo(-10, LH + 10); p.lineTo(-10, 300 + dy);
      for (const o of [0, LW / 2]) [[0, 300], [70, 150], [92, 214], [LW / 4 + 20, 176], [190, 330], [212, 262]].forEach(q => p.lineTo(o + q[0], q[1] + dy));
      p.lineTo(LW, 300 + dy); p.lineTo(LW + 10, LH + 10); p.closePath(); return p; };
    const g = a.createLinearGradient(0, 150, 0, LH); g.addColorStop(0, '#2a6cf0'); g.addColorStop(.45, '#1240b8'); g.addColorStop(1, '#071c5e');
    a.fillStyle = '#ffc72c'; a.fill(seam(-9)); m.fillStyle = 'rgb(40,70,60)'; m.fill(seam(-9));
    a.fillStyle = '#e4002b'; a.fill(seam(-4)); a.fillStyle = g; a.fill(seam(3)); m.fillStyle = 'rgb(0,84,170)'; m.fill(seam(3));
    a.fillStyle = '#e4002b'; a.fillRect(0, 466, LW, 7); a.fillStyle = '#ffc72c'; a.fillRect(0, 473, LW, 2.4); a.fillStyle = '#e4002b'; a.fillRect(0, 44, LW, 3.4);
    m.fillStyle = 'rgb(0,80,120)'; m.fillRect(0, 466, LW, 9);
    const wing = (x, s, fill, stroke) => {
      for (let i = 0; i < 6; i++) {
        const p = new Path2D(), l = 78 - i * 9, up = 62 - i * 19, y = 206 + i * 8.5;
        p.moveTo(235 + s * 20, y); p.bezierCurveTo(235 + s * (30 + l * .4), y - up * .2, 235 + s * (22 + l * .9), y - up * .5, 235 + s * (22 + l), y - up);
        p.bezierCurveTo(235 + s * (24 + l * .92), y - up * .2 + 5, 235 + s * (22 + l * .5), y + 9, 235 + s * 20, y + 9); p.closePath();
        x.fillStyle = fill; x.fill(p); if (stroke) { x.strokeStyle = stroke; x.lineWidth = 1.3; x.stroke(p); }
      }
    };
    [1, -1].forEach(s => { wing(a, s, '#fff', '#0a1f63'); wing(m, s, 'rgb(20,60,60)'); });
    const sun = a.createRadialGradient(226, 212, 3, 235, 222, 37); sun.addColorStop(0, '#fff6c9'); sun.addColorStop(.35, '#ffd545'); sun.addColorStop(.75, '#ff9d1c'); sun.addColorStop(1, '#e4002b');
    a.fillStyle = '#0a1f63'; a.beginPath(); a.arc(235, 222, 38.5, 0, 7); a.fill();
    a.fillStyle = sun; a.beginPath(); a.arc(235, 222, 36, 0, 7); a.fill(); m.fillStyle = 'rgb(105,60,60)'; m.beginPath(); m.arc(235, 222, 36, 0, 7); m.fill();
    const bolt = new Path2D('M242 192 L219 227 L233 227 L227 252 L252 215 L238 215 Z');
    a.fillStyle = '#fff'; a.strokeStyle = '#c4001f'; a.lineWidth = 2; a.stroke(bolt); a.fill(bolt); m.fillStyle = 'rgb(150,50,40)'; m.fill(bolt);
    const V = 'italic 900', B = 'Archivo, "Arial Black", sans-serif';
    text(a, 'VOLTWING', 235, 306, `${V} 25px ${B}`, '#e4002b', { stroke: '#fff', sw: 6, ls: -1 }); text(m, 'VOLTWING', 235, 306, `${V} 25px ${B}`, 'rgb(30,60,60)', { ls: -1 });
    text(a, 'ENERGY DRINK', 235, 326, `800 10px ${B}`, '#fff', { stroke: '#0a1f63', sw: 4, ls: 3 });
    text(a, 'CITRUS + HONEY', 235, 432, `800 9px ${B}`, '#fff', { stroke: '#0a1f63', sw: 3.4, ls: 2 });
    text(a, '250 ML', 235, 450, `800 12px ${B}`, '#fff', { stroke: '#0a1f63', sw: 3.6, ls: 2.5 });
    text(a, 'VOLTWING', 40, 420, `${V} 50px ${B}`, '#fff', { rot: -Math.PI / 2, align: 'left', stroke: '#0a1f63', sw: 5, ls: -2 });
    text(a, 'VOLTWING', 450, 420, `${V} 50px ${B}`, '#fff', { rot: -Math.PI / 2, align: 'left', stroke: '#0a1f63', sw: 5, ls: -2 });
  }

  /* cold-can droplets as a normal map */
  function drops(T) {
    const n = 1024, h = new Float32Array(n * n), r = rng(21);
    const put = (cx, cy, rad) => {
      const R = Math.ceil(rad);
      for (let y = -R; y <= R; y++) for (let x = -R; x <= R; x++) {
        const d = (x * x + y * y * .82) / (rad * rad); if (d >= 1) continue;
        const i = ((cy + y + n) % n | 0) * n + ((cx + x + n) % n | 0); h[i] = Math.max(h[i], Math.sqrt(1 - d) * rad * .55);
      }
    };
    for (let i = 0; i < 2600; i++) put(r() * n | 0, r() * n | 0, 1.3 + r() * 1.8);
    for (let i = 0; i < 520; i++) put(r() * n | 0, r() * n | 0, 3 + r() * 3.5);
    for (let i = 0; i < 70; i++) { const x = r() * n | 0, y = r() * n | 0, q = 6 + r() * 4; put(x, y, q); if (i % 3 === 0) for (let k = 1; k < 9; k++) put(x + (r() - .5) * 3 | 0, y - k * 8 + n | 0, q * (.6 - k * .05)); }
    const d = new Uint8Array(n * n * 4);
    for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
      const i = y * n + x, dx = h[y * n + (x + 1) % n] - h[y * n + (x + n - 1) % n], dy = h[((y + 1) % n) * n + x] - h[((y + n - 1) % n) * n + x];
      const l = 1 / Math.hypot(dx, dy, 2); d[i * 4] = (-dx * l * .5 + .5) * 255; d[i * 4 + 1] = (-dy * l * .5 + .5) * 255; d[i * 4 + 2] = (2 * l * .5 + .5) * 255; d[i * 4 + 3] = 255;
    }
    const t = new T.DataTexture(d, n, n, T.RGBAFormat); t.wrapS = t.wrapT = T.RepeatWrapping; t.magFilter = T.LinearFilter; t.minFilter = T.LinearMipmapLinearFilter; t.generateMipmaps = true; t.needsUpdate = true; return t;
  }

  function create(canvas, start) {
    const T = window.THREE;
    const renderer = new T.WebGLRenderer({ canvas, alpha: true, antialias: true });
    renderer.outputEncoding = T.sRGBEncoding; renderer.toneMapping = T.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.12;
    renderer.autoClear = false;
    const aniso = Math.min(8, renderer.capabilities.getMaxAnisotropy());

    /* studio: two tall softboxes make the long highlights that say "metal cylinder" */
    const studio = new T.Scene();
    studio.add(new T.Mesh(new T.SphereGeometry(40, 24, 12), new T.MeshBasicMaterial({ color: 0x15171b, side: T.BackSide })));
    const box = (k, w, h, x, y, z) => { const p = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({ color: new T.Color(k, k, k), side: T.DoubleSide })); p.position.set(x, y, z); p.lookAt(0, 0, 0); studio.add(p); };
    box(9, 3.4, 22, -11, 2, 8); box(5, 2.2, 20, 13, 0, 3); box(1.1, 9, 12, 5, 2, 14); box(7, 14, 5, 0, 15, 5); box(2.5, 3, 16, -9, 0, -10); box(3, 3, 16, 10, 0, -9);
    const pm = new T.PMREMGenerator(renderer), env = pm.fromScene(studio, .015).texture; pm.dispose();

    const scene = new T.Scene(); scene.environment = env;
    const rimL = new T.DirectionalLight(0x8cff2e, 2.2), rimR = new T.DirectionalLight(0x8cff2e, 1.6), key = new T.DirectionalLight(0xffffff, .7);
    rimL.position.set(-6, 1, -3.5); rimR.position.set(6, -1, -3); key.position.set(-2, 5, 8); scene.add(rimL, rimR, key);

    const tex = (x, srgb) => { const t = new T.CanvasTexture(x.canvas); if (srgb) t.encoding = T.sRGBEncoding; t.anisotropy = aniso; t.wrapS = T.RepeatWrapping; return t; };
    const ra = board(), rm = board(), va = board(), vm = board();
    ripArt(ra, rm, start.colour, start.name); voltArt(va, vm);
    const tR = tex(ra, true), tRm = tex(rm), tV = tex(va, true), tVm = tex(vm);

    /* geometry */
    const P = (l) => l.map(p => new T.Vector2(p[0], p[1]));
    const curve = (a, b, c, d, n) => new T.CubicBezierCurve(...P([a, b, c, d])).getPoints(n);
    const wallPts = [...curve([.86, Y0], [.95, .16], [1, .26], [1, .46], 10), ...Array.from({ length: 14 }, (_, i) => new T.Vector2(1, lerp(.6, H - 1.0, i / 13))), ...curve([1, H - .86], [1, H - .6], [.86, H - .52], [.835, Y1], 14)];
    const wallG = new T.LatheGeometry(wallPts, 128);
    { const p = wallG.attributes.position, u = wallG.attributes.uv; for (let i = 0; i < p.count; i++) u.setY(i, (p.getY(i) - Y0) / (Y1 - Y0)); }
    const baseG = new T.LatheGeometry([...curve([0, .42], [.4, .4], [.62, .2], [.7, .03], 12), ...curve([.7, .03], [.74, -.02], [.79, .02], [.86, Y0], 8)], 96);
    const T0 = H - .1;
    const rimG = new T.LatheGeometry([...curve([.835, Y1], [.825, Y1 + .06], [.83, Y1 + .1], [.875, T0 - .06], 8), ...curve([.875, T0 - .06], [.93, T0 - .02], [.92, T0 + .06], [.85, T0 + .05], 10),
      ...curve([.85, T0 + .05], [.81, T0 + .03], [.8, T0 - .05], [.77, T0 - .13], 8), ...curve([.77, T0 - .13], [.74, T0 - .18], [.71, T0 - .14], [.69, T0 - .07], 8), ...P([[.6, T0 - .065], [.58, T0 - .075], [.3, T0 - .075], [0, T0 - .075]])], 128);

    const alu = new T.MeshStandardMaterial({ color: 0xd9dde3, metalness: 1, roughness: .24, envMapIntensity: 1.1 });
    const aluD = new T.MeshStandardMaterial({ color: 0x33363b, metalness: 1, roughness: .4 });
    const wet = drops(T);

    function makeCan() {
      const u = { uWipe: { value: 0 }, uGlow: { value: .5 }, tB: { value: tV }, tAm: { value: tRm }, tBm: { value: tVm } };
      const skin = new T.MeshPhysicalMaterial({ map: tR, normalMap: wet, normalScale: new T.Vector2(.5, .5), clearcoat: .55, clearcoatRoughness: .12, roughness: 1, metalness: 1, envMapIntensity: 1.05 });
      skin.onBeforeCompile = s => {
        Object.assign(s.uniforms, u);
        s.fragmentShader = s.fragmentShader
          .replace('#include <common>', '#include <common>\nuniform float uWipe,uGlow; uniform sampler2D tB,tAm,tBm; vec3 orm; float wB;')
          .replace('#include <map_fragment>', `wB = smoothstep(-.004,.004,uWipe-vUv.y+.02*sin(vUv.x*25.13)*step(.001,uWipe)*step(uWipe,1.02));
            diffuseColor *= mix(mapTexelToLinear(texture2D(map,vUv)), sRGBToLinear(texture2D(tB,vUv)), wB);
            orm = mix(texture2D(tAm,vUv).rgb, texture2D(tBm,vUv).rgb, wB);`)
          .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = max(.08, orm.g);')
          .replace('#include <metalnessmap_fragment>', 'float metalnessFactor = orm.b;')
          .replace('#include <emissivemap_fragment>', `totalEmissiveRadiance += diffuseColor.rgb*orm.r*uGlow;
            float edge = uWipe-vUv.y+.02*sin(vUv.x*25.13); totalEmissiveRadiance += vec3(1.,.93,.7)*exp(-abs(edge)*46.)*2.6*step(.001,uWipe)*step(uWipe,1.05);`);
      };
      const g = new T.Group(), body = new T.Group(); g.add(body); body.position.y = -H / 2;
      const spin = new T.Group(); body.add(spin);
      const wall = new T.Mesh(wallG, skin); wall.rotation.y = Math.PI; spin.add(wall);
      spin.add(new T.Mesh(baseG, alu), new T.Mesh(rimG, alu));
      // opening score line, rivet, pull tab
      const top = new T.Group(); top.position.y = T0 - .07; spin.add(top);
      const oval = new T.Mesh(new T.TorusGeometry(.25, .012, 8, 48), alu); oval.rotation.x = Math.PI / 2; oval.scale.set(1, .86, 1); oval.position.set(0, .002, .33); top.add(oval);
      const s = new T.Shape(); s.absellipse(0, 0, .19, .36, 0, Math.PI * 2, false); const h1 = new T.Path(); h1.absellipse(0, -.17, .11, .1, 0, Math.PI * 2, true); s.holes.push(h1);
      const tabG = new T.ExtrudeGeometry(s, { depth: .02, bevelEnabled: true, bevelThickness: .02, bevelSize: .025, bevelSegments: 4, curveSegments: 40 });
      const tab = new T.Mesh(tabG, start.tab || alu); tab.rotation.x = -Math.PI / 2 - .05; tab.position.set(0, .05, -.12); top.add(tab);
      const riv = new T.Mesh(new T.CylinderGeometry(.06, .075, .05, 24), alu); riv.position.set(0, .1, .02); top.add(riv);
      return { g, spin, skin, u, tab };
    }
    const tabMat = new T.MeshStandardMaterial({ color: start.colour, metalness: .9, roughness: .28 });
    const can = makeCan(); can.tab.material = tabMat;
    scene.add(can.g);

    const cam = new T.PerspectiveCamera(16, 1, 10, 100000), miniCam = new T.PerspectiveCamera(16, 1, 1, 200);
    let W = 1, Hh = 1, dpr = 1;
    const col = new T.Color(start.colour), gold = new T.Color(0xffc04a), white = new T.Color(0xffffff), silver = new T.Color(0xd9dde3), blue = new T.Color(0x9db8ff);

    /* m: 0 RIPCLAW, 1 VOLTWING. geo: tall can to slim can */
    function pose(m, geo, turn) {
      const wipe = clamp((m - .38) / .26);
      can.u.uWipe.value = wipe * 1.08 - (wipe ? .0 : .1);
      can.spin.scale.set(lerp(1, 118 / 156, geo), lerp(1, 446 / 500, geo), lerp(1, 118 / 156, geo));
      can.spin.position.y = H * (1 - lerp(1, 446 / 500, geo)) / 2;
      can.spin.rotation.y = -turn * Math.PI * 2;
      rimL.color.copy(col).lerp(gold, m); rimR.color.copy(col).lerp(blue, m);
      tabMat.color.copy(col).lerp(silver, wipe); tabMat.envMapIntensity = 1;
      alu.color.set(0x50545a).lerp(silver, wipe);
    }
    return {
      size(w, h) {
        W = w; Hh = h; dpr = Math.min(2, window.devicePixelRatio || 1);
        renderer.setPixelRatio(dpr); renderer.setSize(w, h, false);
        cam.aspect = w / h; cam.position.z = h / 2 / Math.tan(cam.fov * Math.PI / 360); cam.near = cam.position.z * .3; cam.far = cam.position.z * 2; cam.updateProjectionMatrix();
      },
      // x, y: centre in CSS px, height: can height in px, roll in degrees
      draw(o) {
        pose(o.m, o.geo, o.turn);
        const k = o.height / H; can.u.uGlow.value = o.glow;
        can.g.position.set(o.x - W / 2, Hh / 2 - o.y, 0); can.g.scale.setScalar(k);
        can.g.rotation.set(o.pitch, o.yaw, -o.roll * Math.PI / 180, 'ZXY');
        renderer.setScissorTest(false); renderer.setViewport(0, 0, W, Hh); renderer.clear(); if (o.alpha > .002) renderer.render(scene, cam);
      },
      // small cans for the cards: drawn with the same renderer, then copied to a 2D canvas
      mini(cv, m, turn) {
        const w = cv.clientWidth, h = cv.clientHeight; if (!w || !h) return;
        const pw = Math.round(w * dpr), ph = Math.round(h * dpr);
        if (cv.width !== pw || cv.height !== ph) { cv.width = pw; cv.height = ph; }
        pose(m, m, turn); can.u.uGlow.value = .25;
        can.g.position.set(0, 0, 0); can.g.scale.setScalar(1); can.g.rotation.set(.2, 0, -.1, 'ZXY');
        miniCam.aspect = w / h; miniCam.position.set(0, 0, Math.max(7.3, 3.1 / miniCam.aspect) / 2 / Math.tan(8 * Math.PI / 180)); miniCam.updateProjectionMatrix();
        renderer.setViewport(0, Hh - h, w, h); renderer.setScissor(0, Hh - h, w, h); renderer.setScissorTest(true); renderer.clear(); renderer.render(scene, miniCam);
        const c = cv.getContext('2d'); c.clearRect(0, 0, pw, ph); c.drawImage(canvas, 0, 0, pw, ph, 0, 0, pw, ph);
      },
      flavour(colour, name) { col.set(colour); ripArt(ra, rm, colour, name); tR.needsUpdate = tRm.needsUpdate = true; }
    };
  }
  return { create };
})();

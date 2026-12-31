// Sheep are boids that would rather not be near the dog.
const s = {}, X = 20, Z = 13, PEN = { x: 14.5, z: 0, w: 5, h: 5.2 };
const inPen = p => p.x > PEN.x - PEN.w + .7 && Math.abs(p.z) < PEN.h - .4;
function sheep() {
    const wool = g.group(); [[0, .75, 0, .5], [.32, .72, .1, .36], [-.32, .75, -.05, .38], [.05, .85, .25, .34], [0, .8, -.28, .36]].forEach(([x, y, z, r]) => wool.add(g.ball(r, '#fffaf0', { flat: true, detail: 2, at: [x, y, z], rough: 1 })));
    const head = g.group(g.ball(.24, '#3b3440', { at: [0, 0, 0] }), g.box(.34, .08, .12, '#3b3440', { at: [0, .1, -.05] }), g.ball(.045, '#fff', { at: [.11, .07, .19] }), g.ball(.045, '#fff', { at: [-.11, .07, .19] })); head.position.set(0, .85, .62);
    const k = g.group(wool, head); [[.2, .25], [-.2, .25], [.2, -.25], [-.2, -.25]].forEach(([x, z]) => k.add(g.cyl(.06, .06, .45, '#3b3440', { at: [x, .22, z], seg: 8 }))); return k;
}
function dog() { const b = '#2d2a33', w = '#ffffff', k = g.group(g.box(.5, .5, 1.1, b, { at: [0, .65, 0], round: .4 }), g.box(.46, .42, .4, w, { at: [0, .64, .45], round: .4 }), g.box(.42, .42, .45, b, { at: [0, 1.05, .7], round: .35 }), g.box(.2, .2, .3, w, { at: [0, .97, .95], round: .4 }), g.cone(.1, .25, b, { at: [.14, 1.35, .62] }), g.cone(.1, .25, b, { at: [-.14, 1.35, .62] })); s.tail = g.box(.12, .12, .6, b, { at: [0, .85, -.75], round: .4 }); k.add(s.tail); s.legs = [[.17, .35], [-.17, .35], [.17, -.4], [-.17, -.4]].map(([x, z]) => { const l = g.box(.13, .45, .13, w, { at: [x, .22, z] }); k.add(l); return l; }); return k; }
Arcade({
    title: 'Good Dog', about: 'Bring the flock home before sunset. Sheep move away from you, so think about where you are standing.',
    controls: [['Arrows / WASD', 'Run'], ['Mouse held down', 'Run to the pointer'], ['Space', 'Bark']], pad: ['stick', 'Space:Bark'], accent: '#ffe08a', sky: ['#8ec9ee', '#e9f0cf'], hemi: ['#ffffff', '#7c9a55'], ambient: 1.1, sun: 2.2, bloom: .08, fov: 38, shadow: 26, sunPos: [-14, 20, 8],
    begin() { s.day = 1; },
    start() {
        g.floor(160, '#86b858'); g.add(g.box(X * 2 + 1, .1, Z * 2 + 1, '#93c763', { at: [0, 0, 0], cast: false, sharp: true })); s.gone = false;
        const f = [], add = (x, z, r) => f.push({ x, y: .5, z, ry: r }); for (let x = -X; x < X; x += 2) { add(x + 1, -Z - .6, 0); add(x + 1, Z + .6, 0); } for (let z = -Z; z < Z; z += 2) { add(-X - .6, z + 1, Math.PI / 2); add(X + .6, z + 1, Math.PI / 2); }
        for (let i = 0; i < 5; i++) { add(PEN.x - PEN.w + 1 + i * 2, -PEN.h, 0); add(PEN.x - PEN.w + 1 + i * 2, PEN.h, 0); } for (const z of [-1, 1]) add(PEN.x - PEN.w, z * 4.1, Math.PI / 2);
        g.many(new THREE.BoxGeometry(2, .14, .1), '#b98a56', f.flatMap(e => [{ ...e, y: .4 }, { ...e, y: .8 }])); g.many(new THREE.CylinderGeometry(.1, .12, 1.15, 7), '#9a6f42', f.map(e => ({ ...e, x: e.x + Math.cos(e.ry), z: e.z - Math.sin(e.ry) })));
        g.add(g.box(10, .06, PEN.h * 2, '#d9c27c', { cast: false, sharp: true }), PEN.x + .6, .06, 0);
        const barn = g.group(g.box(5, 4, 7, '#c44d3f', { at: [0, 2, 0], sharp: true }), g.box(.2, 2.6, 2.6, '#fff4e0', { at: [-2.5, 1.3, 0] })); [1, -1].forEach(k => barn.add(g.box(3.6, .3, 7.8, '#5c4a52', { at: [k * 1.4, 4.6, 0], rot: [0, 0, -k * .6] }))); g.add(barn, X + 5, 0, -1);
        const tr = []; for (let i = 0; i < 46; i++) { const a = g.rand(6.28), r = g.rand(1.15, 1.9); const x = Math.cos(a) * X * r * 1.15, z = Math.sin(a) * Z * r * 1.4; if ((Math.abs(x) < X + 2 && Math.abs(z) < Z + 2) || (x > X && Math.abs(z) < 8) || z > Z + 1) continue; tr.push({ x, z, k: g.rand(.8, 1.6) }); }
        g.many(new THREE.CylinderGeometry(.22, .3, 1.6, 7), '#8a6242', tr.map(t => ({ x: t.x, y: .8, z: t.z, s: t.k }))); g.many(new THREE.IcosahedronGeometry(1.3, 1), '#fff', tr.map(t => ({ x: t.x, y: 2.4 * t.k, z: t.z, s: t.k, c: g.hsl(g.rand(.22, .32), .45, .42) })), { flat: true });
        g.many(new THREE.ConeGeometry(.06, .3, 4), '#fff', Array.from({ length: 260 }, () => ({ x: g.rand(-X, X), y: .15, z: g.rand(-Z, Z), c: g.pickOne(['#6fa845', '#7fb64f', '#fff3a8', '#ffffff']) })), { cast: false });
        s.rocks = Array.from({ length: Math.min(6, s.day - 1) }, () => ({ x: g.rand(-8, 6), z: g.rand(-9, 9), r: g.rand(1, 1.7) })); s.rocks.forEach(r => g.add(g.ball(r.r, '#9b9a94', { flat: true }), r.x, .3, r.z));
        s.dog = { x: 8, z: 0, vx: 0, vz: 0, a: -1.57, m: g.add(dog()) }; const n = 5 + s.day * 2; s.sheep = Array.from({ length: n }, () => ({ x: g.rand(-17, -2), z: g.rand(-11, 11), vx: 0, vz: 0, a: g.rand(6), hop: g.rand(6), panic: 0, m: g.add(sheep()) })); s.total = 40 + n * 3.4; s.left = s.total; s.was = 0;
        g.look([1.5, 29, 26], [1.5, 0, .4]); this.update(1 / 60, 0); if (g.state === 'play') g.msg(`Day ${s.day}: ${n} sheep`, 2);
    },
    key(c) { if (c === 'Space') { g.note(420, .09, 'square', .12, 0, .6); g.note(380, .1, 'square', .12, .12, .5); s.sheep.forEach(q => { const d = Math.hypot(q.x - s.dog.x, q.z - s.dog.z); if (d < 9) q.panic = 1; }); g.burst(g.v(s.dog.x, 1.4, s.dog.z), '#fff', 10, { speed: 6, gravity: 0, life: .35 }); } },
    update(dt, t) {
        if (s.gone) return; const d = s.dog, a = g.axis(); let ax = a.x, az = -a.y; if (g.pointer.down) { const p = g.onPlane(); if (p) { const dx = p.x - d.x, dz = p.z - d.z, l = Math.hypot(dx, dz); if (l > .6) { ax = dx / l; az = dz / l; } } } const l = Math.hypot(ax, az) || 1; if (l > 1) { ax /= l; az /= l; }
        d.vx = g.ease(d.vx, ax * 12, 7, dt); d.vz = g.ease(d.vz, az * 12, 7, dt);
        const block = (o, r) => { s.rocks.forEach(q => { const dx = o.x - q.x, dz = o.z - q.z, e = Math.hypot(dx, dz) || 1, m = q.r + r; if (e < m) { o.x = q.x + dx / e * m; o.z = q.z + dz / e * m; } }); // fences of the pen
            if (o.x > PEN.x - PEN.w - .3) { [-PEN.h, PEN.h].forEach(z => { if (Math.abs(o.z - z) < .5) o.z = o.pz < z ? z - .5 : z + .5; }); } if (Math.abs(o.x - (PEN.x - PEN.w)) < .5 && Math.abs(o.z) > 3 && Math.abs(o.z) < PEN.h + .3) o.x = o.px < PEN.x - PEN.w ? PEN.x - PEN.w - .5 : PEN.x - PEN.w + .5; o.x = g.clamp(o.x, -X, X); o.z = g.clamp(o.z, -Z, Z); };
        d.px = d.x; d.pz = d.z; d.x += d.vx * dt; d.z += d.vz * dt; block(d, .5); const sp = Math.hypot(d.vx, d.vz); if (sp > .5) { const w = Math.atan2(d.vx, d.vz); d.a += Math.atan2(Math.sin(w - d.a), Math.cos(w - d.a)) * Math.min(1, dt * 12); } d.m.position.set(d.x, Math.abs(Math.sin(t * 14)) * sp * .018, d.z); d.m.rotation.y = d.a; s.tail.rotation.y = Math.sin(t * 13) * .6; s.legs.forEach((q, i) => { q.rotation.x = Math.sin(t * 20 + (i % 3 ? 3.1 : 0)) * sp * .06; });
        let home = 0; for (const q of s.sheep) {
            let fx = 0, fz = 0; const dx = q.x - d.x, dz = q.z - d.z, e = Math.hypot(dx, dz) || 1, R = 6.5 + q.panic * 3, penned = inPen(q); if (e < R) { const k = (1 - e / R) * (penned ? 10 : 34); fx += dx / e * k; fz += dz / e * k; }
            let cx = 0, cz = 0, n = 0, ux = 0, uz = 0; for (const o of s.sheep) if (o !== q) { const ex = o.x - q.x, ez = o.z - q.z, f = Math.hypot(ex, ez) || .1; if (f < 1.25) { fx -= ex / f * (1.25 - f) * 34; fz -= ez / f * (1.25 - f) * 34; } if (f < 6) { cx += ex; cz += ez; ux += o.vx; uz += o.vz; n++; } } if (n && !penned) { const k = e < R ? 1.1 : .35; fx += cx / n * k + ux / n * .5; fz += cz / n * k + uz / n * .5; }
            if (penned) { fx += (PEN.x + 1 - q.x) * .9; fz += -q.z * .3; home++; } else if (q.x > PEN.x - PEN.w - 3 && Math.abs(q.z) < 3.2) fx += 7;
            fx += Math.sin(t * .7 + q.hop * 5) * .8; fz += Math.cos(t * .6 + q.hop * 7) * .8; q.vx += fx * dt; q.vz += fz * dt; const f = Math.exp(-2.4 * dt); q.vx *= f; q.vz *= f; q.panic = Math.max(0, q.panic - dt); const v = Math.hypot(q.vx, q.vz), mx = 6.2; if (v > mx) { q.vx *= mx / v; q.vz *= mx / v; }
            q.px = q.x; q.pz = q.z; q.x += q.vx * dt; q.z += q.vz * dt; block(q, .55); if (v > .4) { const w = Math.atan2(q.vx, q.vz); q.a += Math.atan2(Math.sin(w - q.a), Math.cos(w - q.a)) * Math.min(1, dt * 7); } q.hop += dt * v * 2.4; q.m.position.set(q.x, Math.abs(Math.sin(q.hop)) * Math.min(.3, v * .08), q.z); q.m.rotation.y = q.a; }
        if (home > s.was) g.sfx('coin', home); s.was = home; s.left -= dt; const k = 1 - s.left / s.total; g.setSky(g.hsl(.56 - k * .1, .7, .74 - k * .32), g.hsl(.17 - k * .1, .6, .87 - k * .27)); g.sun.color.setHSL(.12 - k * .07, 1, .88 - k * .2);
        g.hud({ Score: g.score, Home: `${home} / ${s.sheep.length}`, Sunset: Math.ceil(s.left) + 's' });
        if (home === s.sheep.length) { s.gone = true; g.score += home * 10 + Math.ceil(s.left); g.msg('Good dog!', 2); g.sfx('win'); g.burst(g.v(d.x, 2, d.z), ['#ff7a9a', '#fff'], 30, { up: 3 }); s.day++; g.after(2, () => g.rebuild()); } else if (s.left <= 0) g.over({ title: 'The sun has set', text: `${home} of ${s.sheep.length} made it home on day ${s.day}. Still a good dog.` });
    }
});

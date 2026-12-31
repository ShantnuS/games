// Launch parcels between planets. Every level is checked by simulation before it is shown.
const s = {}, HUES = [.02, .08, .13, .36, .5, .58, .74, .86];
function accel(px, pz, out) { out[0] = out[1] = 0; for (const p of s.planets) { const dx = p.x - px, dz = p.z - pz, d2 = dx * dx + dz * dz, d = Math.sqrt(d2), k = p.g / Math.max(d2, 1) / d; out[0] += dx * k; out[1] += dz * k; } }
// Returns the index of the planet hit, or -1.
function fly(b, dt) {
    const a = [0, 0]; accel(b.x, b.z, a); b.vx += a[0] * dt; b.vz += a[1] * dt; b.x += b.vx * dt; b.z += b.vz * dt; b.t += dt;
    if (b.t > .15 || b.left) { for (let i = 0; i < s.planets.length; i++) { const p = s.planets[i], d = Math.hypot(p.x - b.x, p.z - b.z); if (i === 0 && !b.left) { if (d > p.r + 1) b.left = true; if (d < p.r) return 0; continue; } if (d < p.r + .25) return i; } } return -1;
}
function launch(ang, pow) { const h = s.planets[0]; return { x: h.x + Math.cos(ang) * (h.r + .5), z: h.z + Math.sin(ang) * (h.r + .5), vx: Math.cos(ang) * pow, vz: Math.sin(ang) * pow, t: 0 }; }
const gone = b => Math.abs(b.x) > 34 || Math.abs(b.z) > 26 || b.t > 14;
function solve() {
    const goal = s.planets.length - 1, res = [];
    for (let a = 0; a < 72; a++) for (let p = 5; p <= 15; p += 2) { const ang = a / 72 * Math.PI * 2, b = launch(ang, p); let h = -1; while (!gone(b) && h < 0) h = fly(b, 1 / 60); if (h === goal) res.push([ang, p]); }
    return res;
}
function direct() { // is the straight line blocked?
    const a = s.planets[0], b = s.planets[s.planets.length - 1], L = Math.hypot(b.x - a.x, b.z - a.z);
    return !s.planets.slice(1, -1).some(p => { const t = ((p.x - a.x) * (b.x - a.x) + (p.z - a.z) * (b.z - a.z)) / L / L; return t > 0 && t < 1 && Math.hypot(a.x + t * (b.x - a.x) - p.x, a.z + t * (b.z - a.z) - p.z) < p.r + .5; });
}
function makeLevel() {
    for (let tries = 0; ; tries++) {
        const n = Math.min(5, 1 + Math.floor(s.lvl / 2)); s.planets = [{ x: -15, z: g.rand(-7, 7), r: 1.7, g: 22 }];
        for (let i = 0; i < n; i++) { const r = g.rand(1.3, 3); s.planets.push({ x: g.rand(-8, 9), z: g.rand(-8, 8), r, g: r * r * r * 7 + 20 }); }
        s.planets.push({ x: g.rand(12, 16), z: g.rand(-7, 7), r: 1.5, g: 20 });
        if (s.planets.some((p, i) => s.planets.some((q, j) => j > i && Math.hypot(p.x - q.x, p.z - q.z) < p.r + q.r + 2.2))) continue;
        if (s.lvl > 2 && tries < 60 && direct()) continue;
        s.solutions = solve(); if (s.solutions.length >= 3) break;
    }
}
function planetMesh(p, i) {
    const goal = i === s.planets.length - 1, home = i === 0, hue = home ? .56 : goal ? .37 : HUES[(i * 3 + s.lvl) % 8], k = g.group();
    const geo = new THREE.IcosahedronGeometry(p.r, 5), pos = geo.attributes.position, col = [], v = g.v(), c = new THREE.Color(), seed = g.rand(50);
    for (let j = 0; j < pos.count; j++) { v.fromBufferAttribute(pos, j).normalize(); const f = Math.sin(v.x * 4 + seed) + Math.sin(v.y * 5 + v.z * 3 + seed) + Math.sin(v.z * 7 - seed) * .5; v.multiplyScalar(p.r * (1 + (f > .4 ? .05 : 0))); pos.setXYZ(j, v.x, v.y, v.z); c.setHSL(hue + (f > .4 ? .07 : 0), .6, f > .4 ? .62 : .42); col.push(c.r, c.g, c.b); }
    geo.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); geo.computeVertexNormals();
    const m = g.mesh(geo, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .8, flatShading: true })); k.add(m); k.spin = m;
    const air = g.mesh(new THREE.SphereGeometry(p.r * 1.12, 24, 16), g.hsl(hue, .8, .7), { alpha: .13, cast: false }); k.add(air);
    if (!home && !goal && p.r > 2.1) { const r = g.ring(p.r * 1.55, .1, g.hsl(hue + .1), { glow: .3 }); r.rotation.x = 1.25; r.scale.z = .3; k.add(r); }
    if (home || goal) { const pole = g.cyl(.06, .06, 1.6, '#ffffff', { at: [0, p.r + .7, 0] }), box = g.box(.9, .6, .6, home ? '#ff5a4f' : '#5dff9a', { at: [0, p.r + 1.5, 0], glow: .5 }); k.add(pole, box); }
    if (goal) { s.halo = g.ring(p.r + .9, .07, '#5dff9a', { glow: 2, cast: false }); s.halo.rotation.x = Math.PI / 2; k.add(s.halo); }
    k.position.set(p.x, 0, p.z); return g.add(k);
}
function fire(ang, pow) {
    if (s.parcel) return; s.parcel = launch(ang, pow); s.first = s.first === undefined; s.box = g.add(g.group(g.box(.6, .45, .45, '#ffcf8a', { glow: .25 }), g.box(.64, .12, .48, '#ff5a4f', { glow: .4 }))); g.sfx('whoosh'); s.trailT = 0;
}
Arcade({
    title: 'Gravity Post', about: 'Fling parcels to the green planet. Space is empty but it is not flat: every planet bends the route.',
    controls: [['Drag and release', 'Aim and launch from the blue planet'], ['Longer drag', 'More speed']],
    accent: '#ffb45e', sky: ['#1c1440', '#060512'], bloom: .5, bloomAt: .7, fov: 46, shadow: 30, sunPos: [-16, 14, 12],
    begin() { s.lvl = 1; s.stamps = 6; },
    start() {
        Object.assign(s, { parcel: null, aim: null, first: undefined, trail: [] }); makeLevel(); g.stars(); s.meshes = s.planets.map(planetMesh);
        s.dots = g.many(new THREE.SphereGeometry(.13, 8, 6), new THREE.MeshBasicMaterial({ color: '#ffffff' }), Array.from({ length: 40 }, () => ({ s: 0 })), { cast: false });
        s.marks = g.many(new THREE.SphereGeometry(.07, 6, 5), new THREE.MeshBasicMaterial({ color: '#ff9d6b' }), Array.from({ length: 400 }, () => ({ s: 0 })), { cast: false }); s.mark = 0;
        g.look([0, 30, 19], [0, 0, 1.2]); g.hud({ Delivered: g.score, Stamps: s.stamps });
        if (g.state === 'play' && s.lvl === 1) g.hint('Drag anywhere, then let go. Like a slingshot, but forwards.');
    },
    down(p) { if (!s.parcel) s.aim = { x: p.px, y: p.py, ang: 0, pow: 0 }; },
    move(p) { if (!s.aim) return; const dx = p.px - s.aim.x, dy = p.py - s.aim.y, L = Math.hypot(dx, dy); s.aim.ang = Math.atan2(dy, dx); s.aim.pow = L < 12 ? 0 : g.clamp(4 + L / 22, 4, 16); },
    up() { if (s.aim && s.aim.pow) { g.hint(''); fire(s.aim.ang, s.aim.pow); } s.aim = null; },
    update(dt, t) {
        s.meshes.forEach((m, i) => { m.spin.rotation.y += dt * (.15 + i * .03); }); s.halo.scale.setScalar(1 + Math.sin(t * 3) * .06);
        const b = s.aim && s.aim.pow ? launch(s.aim.ang, s.aim.pow) : null; let dead = false;
        for (let i = 0; i < 40; i++) { if (b && !dead) for (let k = 0; k < 3; k++) if (fly(b, 1 / 60) >= 0) dead = true; s.dots.put(i, b && !dead ? { x: b.x, z: b.z, s: 1.1 - i / 48 } : { s: 0 }); }
        if (!s.parcel) return;
        let h = -1; s.acc = (s.acc || 0) + dt; while (s.acc >= 1 / 60 && h < 0) { s.acc -= 1 / 60; h = fly(s.parcel, 1 / 60); }
        const q = s.parcel; s.box.position.set(q.x, 0, q.z); s.box.rotation.y += dt * 4; s.box.rotation.x += dt * 2;
        if ((s.trailT -= dt) < 0) { s.trailT = .05; s.marks.put(s.mark++ % 400, { x: q.x, z: q.z, s: 1 }); }
        if (h < 0 && !gone(q)) return;
        g.remove(s.box); s.parcel = null; const at = g.v(q.x, 0, q.z);
        if (h === s.planets.length - 1) {
            g.score++; g.burst(at, ['#5dff9a', '#fff', '#ffcf8a'], 40, { gravity: 0 }); g.sfx('win'); if (s.first) s.stamps++; g.msg(s.first ? 'First try! Extra stamp' : 'Delivered'); s.lvl++; s.first = false;
            g.hud({ Delivered: g.score, Stamps: s.stamps }); g.after(1.3, () => g.rebuild()); s.parcel = null; s.aim = null;
        } else {
            s.stamps--; g.hud({ Stamps: s.stamps }); g.sfx('bad'); if (h >= 0) { g.burst(at, '#ff8a5b', 24, { gravity: 0 }); g.shake(.4); } else g.msg('Lost in space');
            if (s.stamps <= 0) g.over({ title: 'Out of stamps', text: 'The post office is closed for today.' });
        }
    }
});

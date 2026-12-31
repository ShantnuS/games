// Beams bounce off mirrors. Levels are made by drawing the solved paths first, then turning the mirrors.
const s = {}, BEAM = ['#ff5d7a', '#5fd8ff', '#ffe25a'], D = [[1, 0], [0, 1], [-1, 0], [0, -1]];
const turn = (d, m) => m ? [3, 2, 1, 0][d] : [1, 0, 3, 2][d]; // m=1 is '/', m=0 is '\'
const wx = x => (x - (s.W - 1) / 2) * 1.6, wz = y => (y - (s.H - 1) / 2) * 1.6, at = (x, y) => s.grid[y * s.W + x], inside = (x, y) => x >= 0 && y >= 0 && x < s.W && y < s.H;
function trace(e) { let { x, y, d } = e; const pts = [[x, y]], hits = []; for (let i = 0; i < 200; i++) { x += D[d][0]; y += D[d][1]; pts.push([x, y]); if (!inside(x, y)) break; const c = at(x, y); if (!c) continue; if (c.t === 'mirror') d = turn(d, c.m); else if (c.t === 'gem') hits.push(c); else break; } return { pts, hits }; }
function make() {
    for (;;) {
        s.W = Math.min(11, 7 + (s.lvl >> 1)); s.H = Math.min(8, 5 + (s.lvl >> 1)); s.grid = Array(s.W * s.H).fill(null); s.src = []; const used = new Set(), colours = s.lvl < 2 ? 1 : s.lvl < 6 ? 2 : 3; let ok = true;
        for (let c = 0; c < colours && ok; c++) {
            let x = -1, y = g.int(0, s.H - 1), d = 0; if (c === 1) { x = s.W; d = 2; } if (c === 2) { x = g.int(0, s.W - 1); y = -1; d = 1; }
            if (s.src.some(e => e.x === x && e.y === y)) { ok = false; break; }
            s.src.push({ x, y, d, c }); let mirrors = 0, gems = 0, since = 0; const want = 2 + Math.min(3, s.lvl >> 1), wantG = 1 + (s.lvl > 3 ? 1 : 0);
            for (let i = 0; i < 90; i++) {
                x += D[d][0]; y += D[d][1]; if (!inside(x, y)) break; const k = y * s.W + x, here = s.grid[k]; since++;
                if (here) { if (here.t === 'mirror') { d = turn(d, here.m); continue; } if (here.c !== c) { ok = false; break; } continue; }
                if (used.has(k)) continue; used.add(k); const nx = x + D[d][0], ny = y + D[d][1];
                if (mirrors < want && since > 1 && (!inside(nx, ny) || Math.random() < .45)) { const m = g.int(0, 1); s.grid[k] = { t: 'mirror', m, x, y }; d = turn(d, m); mirrors++; since = 0; }
                else if (mirrors > gems && gems < wantG && Math.random() < .4) { s.grid[k] = { t: 'gem', c, x, y }; gems++; }
            }
            if (mirrors < 2 || !gems) ok = false;
        }
        if (!ok) continue; const gems = s.grid.filter(c => c && c.t === 'gem'), solved = () => { const h = new Set(); s.src.forEach(e => trace(e).hits.forEach(q => { if (q.c === e.c) h.add(q); })); return h.size === gems.length; };
        if (!solved()) continue;
        for (let i = 0; i < 2 + s.lvl; i++) { const k = g.int(0, s.W * s.H - 1); if (!s.grid[k] && !used.has(k)) s.grid[k] = { t: 'mirror', m: g.int(0, 1), x: k % s.W, y: Math.floor(k / s.W) }; }
        s.answer = s.grid.map(c => c && c.m); s.grid.forEach(c => { if (c && c.t === 'mirror') c.m = g.int(0, 1); }); if (!solved()) return;
    }
}
function shine() {
    s.beams.forEach(g.remove); s.beams = []; const lit = new Set();
    s.src.forEach(e => { const { pts, hits } = trace(e); hits.forEach(h => { if (h.c === e.c) lit.add(h); }); const o = s.src.indexOf(e) * .1;
        for (let i = 1, a = 0; i < pts.length; i++) { const nx = pts[i + 1]; const same = nx && Math.sign(nx[0] - pts[i][0]) === Math.sign(pts[i][0] - pts[a][0]) && Math.sign(nx[1] - pts[i][1]) === Math.sign(pts[i][1] - pts[a][1]); if (same) continue;
            const A = g.v(wx(pts[a][0]), .75 + o, wz(pts[a][1])), B = g.v(wx(pts[i][0]), .75 + o, wz(pts[i][1])), m = g.cyl(.055, .055, A.distanceTo(B), BEAM[e.c], { glow: 3, cast: false, receive: false, seg: 8 }); m.position.lerpVectors(A, B, .5); m.quaternion.setFromUnitVectors(g.v(0, 1, 0), B.sub(A).normalize()); g.add(m); s.beams.push(m); a = i; } });
    s.gems.forEach(q => { const on = lit.has(q), was = q.on; q.on = on; q.mat.emissiveIntensity = on ? 1.8 : .12; if (on && !was && s.ready) { g.sfx('coin', s.gems.indexOf(q) * 2); g.burst(q.m.position, BEAM[q.c], 14, { gravity: 2 }); } });
    g.hud({ Garden: s.lvl, Flowers: `${lit.size} / ${s.gems.length}`, Turns: s.turns });
    if (s.ready && lit.size === s.gems.length) { s.win = true; g.msg('In full bloom'); g.sfx('win'); s.gems.forEach(q => g.burst(q.m.position, BEAM, 20, { up: 3 })); g.after(1.6, () => { g.score = s.lvl; g.save('level', ++s.lvl); g.rebuild(); }); }
}
Arcade({
    title: 'Prism Garden', about: 'Crystal flowers open only in light of their own colour. Turn the mirrors to carry each beam to its flowers.',
    controls: [['Click a mirror', 'Turn it']], accent: '#ff9fc0', sky: ['#1a3b46', '#08161f'], bloom: .55, bloomAt: .75, fov: 38, ambient: .5, sun: 1.2,
    begin() { s.lvl = g.load('level', 1); }, start() {
        make(); Object.assign(s, { ready: false, win: false, turns: 0, beams: [] }); const tiles = []; for (let y = 0; y < s.H; y++) for (let x = 0; x < s.W; x++) tiles.push({ x: wx(x), y: -.15, z: wz(y), c: (x + y) % 2 ? '#2f6b57' : '#377a62' });
        g.many(new THREE.RoundedBoxGeometry(1.55, .3, 1.55, 2, .08), '#ffffff', tiles, { cast: false }); g.add(g.box(s.W * 1.6 + 3.6, .5, s.H * 1.6 + 3.6, '#1d3a3a'), 0, -.5, 0);
        const tuft = []; for (let i = 0; i < 90; i++) { const a = g.rand(6.28), e = 1.05 + g.rand(.25); tuft.push({ x: Math.cos(a) * (s.W * .8 + 1.6) * e, z: Math.sin(a) * (s.H * .8 + 1.6) * e, y: -.1, s: [.6, g.rand(.5, 2), .6], ry: g.rand(6), rz: g.rand(-.3, .3), c: g.hsl(g.rand(.36, .48), .5, g.rand(.25, .45)) }); } g.many(new THREE.ConeGeometry(.16, .9, 5), '#fff', tuft);
        s.src.forEach(e => { const k = g.group(g.cyl(.4, .5, .6, '#20303c', { at: [0, .3, 0] }), g.ball(.33, BEAM[e.c], { glow: 2, at: [0, .75, 0] })); g.add(k, wx(e.x), 0, wz(e.y)); });
        s.mirrors = s.grid.filter(c => c && c.t === 'mirror'); s.gems = s.grid.filter(c => c && c.t === 'gem');
        s.mirrors.forEach(c => { c.o = g.group(g.cyl(.5, .58, .22, '#c9b48a', { at: [0, .1, 0] }), g.box(1.3, .95, .1, '#e8f6ff', { metal: .9, rough: .08, at: [0, .75, 0] })); c.o.rotation.y = c.m ? Math.PI / 4 : -Math.PI / 4; g.add(c.o, wx(c.x), 0, wz(c.y)); });
        s.gems.forEach(q => { q.mat = g.mat(BEAM[q.c], { glow: .1, rough: .25 }); q.m = g.group(); for (let i = 0; i < 6; i++) { const p = g.mesh(new THREE.ConeGeometry(.17, .8, 4), q.mat), a = i / 6 * 6.283; p.position.set(Math.cos(a) * .26, .75, Math.sin(a) * .26); p.rotation.set(Math.sin(a) * .7, 0, -Math.cos(a) * .7); q.m.add(p); } q.m.add(g.cyl(.05, .07, .6, '#4fae6c', { at: [0, .3, 0] })); g.add(q.m, wx(q.x), 0, wz(q.y)); });
        const k = Math.max(s.W * 1.35, s.H * 2); g.look([0, k * 1.55, k * 1.05], [0, 0, .2]); shine(); s.ready = true;
    },
    down() { if (s.win) return; const c = s.mirrors.find(q => { const p = g.onPlane([0, 1, 0], .5); return p && Math.abs(p.x - wx(q.x)) < .75 && Math.abs(p.z - wz(q.y)) < .75; }); if (!c) return; c.m = 1 - c.m; s.turns++; g.sfx('move', s.turns % 7); const a = c.o.rotation.y; g.tween(.18, k => { c.o.rotation.y = a + Math.PI / 2 * k; }); shine(); },
    update(dt, t) { s.gems.forEach((q, i) => { q.m.rotation.y += dt * (q.on ? 1.2 : .1); const k = q.on ? 1.15 + Math.sin(t * 3 + i) * .05 : .85; q.m.scale.setScalar(g.ease(q.m.scale.x, k, 6, dt)); }); }
});

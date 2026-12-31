// Roll a 1x1x2 block and stand it in the hole. A breadth-first search checks every level and sets par.
const s = {}, KEY = (x, y) => x + ',' + y;
// State: x, y, o  (o: 0 standing, 1 lying along x, 2 lying along y); x,y is the smaller corner.
function roll(b, dx, dy) {
    const { x, y, o } = b; if (o === 0) return dx ? { x: dx > 0 ? x + 1 : x - 2, y, o: 1 } : { x, y: dy > 0 ? y + 1 : y - 2, o: 2 };
    if (o === 1) return dx ? { x: dx > 0 ? x + 2 : x - 1, y, o: 0 } : { x, y: y + dy, o: 1 }; return dy ? { x, y: dy > 0 ? y + 2 : y - 1, o: 0 } : { x: x + dx, y, o: 2 };
}
const cells = b => b.o === 0 ? [[b.x, b.y]] : b.o === 1 ? [[b.x, b.y], [b.x + 1, b.y]] : [[b.x, b.y], [b.x, b.y + 1]], id = b => b.x + ',' + b.y + ',' + b.o, DIRS = [[1, 0], [-1, 0], [0, 1], [0, -1]];
const stands = b => cells(b).every(c => s.tiles.has(KEY(...c))) && !(b.o === 0 && s.weak.has(KEY(b.x, b.y)));
function bfs() { const seen = { [id(s.b)]: null }, q = [s.b]; while (q.length) { const b = q.shift(); if (b.o === 0 && KEY(b.x, b.y) === s.goal) { const path = []; let k = id(b); while (seen[k]) { path.unshift(seen[k][1]); k = seen[k][0]; } return path; } for (const d of DIRS) { const n = roll(b, ...d); if (stands(n) && !(id(n) in seen)) { seen[id(n)] = [id(b), d]; q.push(n); } } } return null; }
function make() {
    const rnd = g.seeded(s.lvl * 7919 + 17), want = Math.min(26, 5 + s.lvl * 1.6);
    for (let n = 0; ; n++) {
        s.tiles = new Set(); s.weak = new Set(); let b = { x: 0, y: 0, o: 0 }; s.b = { ...b }; s.tiles.add('0,0'); const steps = 12 + s.lvl * 3;
        for (let i = 0; i < steps || b.o; i++) { let m; do m = roll(b, ...DIRS[Math.floor(rnd() * 4)]); while (cells(m).some(c => Math.abs(c[0]) > 6 || Math.abs(c[1]) > 4)); b = m; cells(b).forEach(c => s.tiles.add(KEY(...c))); }
        s.goal = KEY(b.x, b.y); if (s.goal === '0,0') continue;
        if (s.lvl > 3) [...s.tiles].forEach(k => { if (k !== s.goal && k !== '0,0' && rnd() < .13) s.weak.add(k); });
        s.path = bfs(); if (s.path && s.path.length >= want - n / 150) return;
    }
}
function place() { const b = s.b, m = s.block; m.rotation.set(0, 0, 0); m.quaternion.identity(); m.position.set(b.x + (b.o === 1 ? .5 : 0), b.o ? .5 : 1, b.y + (b.o === 2 ? .5 : 0)); m.scale.set(b.o === 1 ? 2 : 1, b.o ? 1 : 2, b.o === 2 ? 2 : 1); }
function move(dx, dy) {
    if (s.lock) return; s.lock = true; const b = s.b, n = roll(b, dx, dy), m = s.block, axis = g.v(dy, 0, -dx), pivot = g.v(0, 0, 0); s.moves++; g.hud({ Moves: `${s.moves} (par ${s.path.length})` });
    pivot.x = dx ? (dx > 0 ? b.x + (b.o === 1 ? 1.5 : .5) : b.x - .5) : m.position.x; pivot.z = dy ? (dy > 0 ? b.y + (b.o === 2 ? 1.5 : .5) : b.y - .5) : m.position.z;
    const p0 = m.position.clone().sub(pivot); g.tween(.17, k => { const a = k * Math.PI / 2; m.quaternion.setFromAxisAngle(axis, a); m.position.copy(p0).applyAxisAngle(axis, a).add(pivot); }, () => {
        s.b = n; place(); g.sfx('move', n.o ? -4 : 3); g.shake(.05);
        if (!stands(n)) { const v = g.v(dx * 2.5, 0, dy * 2.5); let vy = 0; if (n.o === 0 && s.weak.has(KEY(n.x, n.y))) { g.remove(s.tileMesh[KEY(n.x, n.y)]); g.burst(g.v(n.x, 0, n.y), '#ffb35c', 20); g.msg('Orange glass cannot hold you upright'); } g.sfx('lose'); const y0 = m.position.y, x0 = m.position.x, z0 = m.position.z; g.tween(.9, (k, r) => { vy = -14 * r * r; m.position.set(x0 + v.x * r, y0 + vy, z0 + v.z * r); m.rotateOnWorldAxis(axis, .08); }, () => { s.falls++; g.rebuild(); }); }
        else if (n.o === 0 && KEY(n.x, n.y) === s.goal) { g.sfx('win'); g.burst(g.v(n.x, .4, n.y), ['#7df5e0', '#fff'], 40, { up: 4 }); g.msg(s.moves <= s.path.length ? 'Perfect. Par!' : 'Home'); const y0 = m.position.y; g.tween(.6, k => { m.position.y = y0 - k * 2.6; }, () => { g.score++; g.save('level', ++s.lvl); g.rebuild(); }); }
        else s.lock = false;
    }, 'linear');
}
Arcade({
    title: 'Monolith', about: 'Tip the block end over end and drop it upright into the glowing hole. The floor stops where the floor stops.',
    controls: [['Arrows / WASD', 'Roll'], ['R', 'Start the level again']], pad: ['steps'], accent: '#7df5e0', sky: ['#28586b', '#0b1b2a'], bloom: .3, bloomAt: 1, fov: 36, shadow: 14,
    begin() { s.lvl = g.load('level', 1); s.falls = 0; },
    start() {
        make(); s.moves = 0; s.lock = false; s.tileMesh = {}; let x0 = 99, x1 = -99, y0 = 99, y1 = -99;
        s.tiles.forEach(k => { const [x, y] = k.split(',').map(Number); x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); if (k === s.goal) return; const w = s.weak.has(k), m = g.box(.95, .26, .95, w ? '#ff9d3c' : (x + y) % 2 ? '#93abb3' : '#7c969f', w ? { alpha: .75, glow: .25 } : { rough: .7 }); g.add(m, x, -4 - g.rand(5), y); s.tileMesh[k] = m; const f = m.position.y; g.tween(.4 + g.rand(.4), e => { m.position.y = g.lerp(f, -.13, e); }, null, 'out'); });
        const [gx, gy] = s.goal.split(',').map(Number); s.hole = g.add(g.group(g.box(.95, .05, .95, '#082b30', { at: [0, -.25, 0] })), gx, 0, gy); [[.45, 0, .06, .96], [-.45, 0, .06, .96], [0, .45, .96, .06], [0, -.45, .96, .06]].forEach(([x, z, w, d]) => s.hole.add(g.box(w, .28, d, '#7df5e0', { at: [x, -.12, z], glow: 1.6 }))); s.hole.add(g.glow('#7df5e0', 5, 5, [0, .6, 0]));
        s.block = g.add(g.box(.94, .94, .94, '#e2495b', { rough: .3, metal: .2, round: .07 })); place();
        const cx = (x0 + x1) / 2, cy = (y0 + y1) / 2, k = Math.max(x1 - x0 + 3, (y1 - y0 + 3) * 1.5, 8); g.look([cx + k * .28, k * 1.05, cy + k * 1.05], [cx, 0, cy]); g.lightAt(g.v(cx, 0, cy));
        g.many(new THREE.OctahedronGeometry(.5), '#3b7486', Array.from({ length: 50 }, () => ({ x: cx + g.rand(-30, 30), y: g.rand(-26, -9), z: cy + g.rand(-28, 14), s: [g.rand(.4, 2), g.rand(1, 5), g.rand(.4, 2)], ry: g.rand(6) })), { cast: false, flat: true });
        g.hud({ Level: s.lvl, Moves: `0 (par ${s.path.length})` }); if (g.state === 'play' && s.lvl === 1) g.hint('Stand the block on end in the glowing square');
    },
    key(c) { const d = g.dir(c); if (d) move(...d); else if (c === 'KeyR' && !s.lock) g.rebuild(); }, update() {}
});

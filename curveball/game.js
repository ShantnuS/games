// Tennis down a glowing tunnel. Moving the paddle as you hit puts spin on the ball.
const s = {}, W = 6, H = 4, L = 26, P = [1.35, 1];
function serve(dir) { s.b = { x: 0, y: 0, z: dir > 0 ? L / 2 - 1.5 : -L / 2 + 1.5, vx: g.rand(-2, 2), vy: g.rand(-2, 2), vz: -dir * s.speed, sx: 0, sy: 0 }; s.wait = .8; s.rally = 0; }
function paddle(c) { const k = g.group(g.box(P[0] * 2, P[1] * 2, .12, c, { alpha: .12, glow: .3, cast: false })), e = o => k.add(g.box(o[0], o[1], .16, c, { glow: 2, at: [o[2], o[3], 0], cast: false })); e([P[0] * 2, .08, 0, P[1]]); e([P[0] * 2, .08, 0, -P[1]]); e([.08, P[1] * 2, P[0], 0]); e([.08, P[1] * 2, -P[0], 0]); return g.add(k); }
Arcade({
    title: 'Curveball', about: 'Pong with depth. Swipe your paddle as you hit the ball to bend it past the other side. First to 7.',
    controls: [['Mouse', 'Move your paddle'], ['Arrows / WASD', 'Move your paddle'], ['Swipe on contact', 'Add spin']], pad: ['stick'], accent: '#ff9d5c', sky: ['#0d0a20', '#0d0a20'], bloom: .75, bloomAt: .5, fov: 58, minAspect: 1.5,
    start() {
        const line = (w, h, d, x, y, z, c, k = 1.1) => g.add(g.box(w, h, d, c, { glow: k, cast: false, sharp: true }), x, y, z); for (let i = 0; i <= 10; i++) { const z = -L / 2 + i * L / 10, c = g.hsl(.62 + i * .035, .8, .55); line(W * 2, .04, .04, 0, H, z, c); line(W * 2, .04, .04, 0, -H, z, c); line(.04, H * 2, .04, W, 0, z, c); line(.04, H * 2, .04, -W, 0, z, c); } [[W, H], [-W, H], [W, -H], [-W, -H]].forEach(([x, y]) => line(.05, .05, L, x, y, 0, '#8b7bff'));
        [[W * 2, .1, 0, H + .1], [W * 2, .1, 0, -H - .1], [.1, H * 2, W + .1, 0], [.1, H * 2, -W - .1, 0]].forEach(([w, h, x, y]) => g.add(g.box(w, h, L, '#191438', { cast: false, sharp: true, rough: .35 }), x, y, 0));
        s.me = { x: 0, y: 0, vx: 0, vy: 0, m: paddle('#ff9d5c') }; s.ai = { x: 0, y: 0, vx: 0, vy: 0, m: paddle('#4fd7ff') }; s.me.m.position.z = L / 2; s.ai.m.position.z = -L / 2;
        s.ball = g.add(g.group(g.ball(.38, '#ffffff', { glow: 1.1, cast: false }), g.glow('#fff', 30, 12))); s.ring = g.add(g.group()); [[W * 2, .07, 0, H], [W * 2, .07, 0, -H], [.07, H * 2, W, 0], [.07, H * 2, -W, 0]].forEach(([w, h, x, y]) => s.ring.add(g.box(w, h, .07, '#fff', { glow: 1.5, at: [x * .99, y * .99, 0], cast: false, sharp: true })));
        s.you = 0; s.them = 0; s.speed = 15; serve(1); g.look([0, 0, L / 2 + 8.5], [0, 0, 0]); g.hud({ You: 0, Them: 0, Rally: 0 });
    },
    update(dt) {
        const m = s.me, a = g.axis(), px = m.x, py = m.y; if (a.x || a.y) { s.kb = true; m.x += a.x * 12 * dt; m.y += a.y * 12 * dt; } else if (g.pointer.on && (!s.kb || g.pointer.px !== s.lp)) { s.kb = false; const p = g.onPlane([0, 0, 1], L / 2); if (p) { m.x = g.ease(m.x, p.x, 28, dt); m.y = g.ease(m.y, p.y, 28, dt); } } s.lp = g.pointer.px;
        m.x = g.clamp(m.x, -W + P[0], W - P[0]); m.y = g.clamp(m.y, -H + P[1], H - P[1]); m.vx = g.ease(m.vx, (m.x - px) / dt, 14, dt); m.vy = g.ease(m.vy, (m.y - py) / dt, 14, dt); m.m.position.set(m.x, m.y, L / 2); m.m.rotation.set(m.vy * .012, -m.vx * .012, 0);
        const b = s.b, o = s.ai, lvl = 3.6 + s.you * .65, tx = b.vz < 0 ? b.x : 0, ty = b.vz < 0 ? b.y : 0; o.vx = g.clamp((tx - o.x) * 5, -lvl, lvl); o.vy = g.clamp((ty - o.y) * 5, -lvl, lvl); o.x = g.clamp(o.x + o.vx * dt, -W + P[0], W - P[0]); o.y = g.clamp(o.y + o.vy * dt, -H + P[1], H - P[1]); o.m.position.set(o.x, o.y, -L / 2);
        g.camera.position.x = g.ease(g.camera.position.x, m.x * .22, 5, dt); g.camera.position.y = g.ease(g.camera.position.y, m.y * .22, 5, dt); s.ball.position.set(b.x, b.y, b.z); s.ring.position.z = b.z; if ((s.wait -= dt) > 0) return;
        b.vx += b.sx * dt; b.vy += b.sy * dt; const f = Math.exp(-.5 * dt); b.sx *= f; b.sy *= f; b.x += b.vx * dt; b.y += b.vy * dt; b.z += b.vz * dt; s.ball.rotation.y += b.sx * dt;
        if (Math.abs(b.sx) + Math.abs(b.sy) > 6) g.burst(s.ball.position, '#ffb27a', 1, { speed: .5, gravity: 0, life: .5, size: .22 });
        [['x', W], ['y', H]].forEach(([k, lim]) => { if (Math.abs(b[k]) > lim - .38) { b[k] = Math.sign(b[k]) * (lim - .38); b['v' + k] *= -1; b['s' + k] *= -.4; g.sfx('tick', 3); } });
        const side = Math.sign(b.vz), q = side > 0 ? m : o; if (b.z * side > L / 2 - .4) {
            if (Math.abs(b.x - q.x) < P[0] + .35 && Math.abs(b.y - q.y) < P[1] + .35) { b.z = side * (L / 2 - .42); s.rally++; b.vz = -side * Math.min(32, s.speed + s.rally * .55); b.vx = b.vx * .8 + (b.x - q.x) * 2.4; b.vy = b.vy * .8 + (b.y - q.y) * 2.4; b.sx = g.clamp(-q.vx * 1.5, -26, 26); b.sy = g.clamp(-q.vy * 1.5, -26, 26); b.vx += q.vx * .35; b.vy += q.vy * .35; g.sfx('move', side > 0 ? 8 : 1); g.burst(s.ball.position, side > 0 ? '#ff9d5c' : '#4fd7ff', 14, { gravity: 0 }); g.hud({ Rally: s.rally }); }
            else { if (side > 0) s.them++; else s.you++; g.score = Math.max(0, s.you * 10 - s.them * 3); g.hud({ You: s.you, Them: s.them }); g.shake(.5); g.sfx(side > 0 ? 'bad' : 'coin'); g.burst(s.ball.position, side > 0 ? '#4fd7ff' : '#ff9d5c', 50, { gravity: 0, speed: 10 }); s.speed = Math.min(23, s.speed + .6); if (s.you >= 7 || s.them >= 7) { s.ball.visible = false; g.over({ win: s.you > s.them, title: s.you > s.them ? 'You win!' : 'They win', text: `${s.you} to ${s.them}`, score: g.score }); } else { g.msg(side > 0 ? 'Their point' : 'Your point', 1); serve(side); } }
        }
    }
});

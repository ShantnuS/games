// The cave is only drawn where a sonar pulse has recently passed.
const PULSES = 5, s = {};
const bendX = z => Math.sin(z * 0.021) * 14 + Math.sin(z * 0.047) * 4;
const bendY = z => Math.sin(z * 0.017 + 2) * 8;
const caveR = 7.5;

function echoMaterial(color, own = 0) {
    return new THREE.ShaderMaterial({
        side: THREE.DoubleSide,
        uniforms: { c: { value: new THREE.Color(color) }, own: { value: own }, pulse: s.uniform, bat: s.bat },
        vertexShader: 'varying vec3 w; varying vec3 n; void main(){ vec4 p = modelMatrix*vec4(position,1.); w=p.xyz; n=normalize(mat3(modelMatrix)*normal); gl_Position=projectionMatrix*viewMatrix*p; }',
        fragmentShader: `uniform vec3 c; uniform float own; uniform vec4 pulse[${PULSES}]; uniform vec3 bat; varying vec3 w; varying vec3 n;
        void main(){ float l = own; vec3 N = normalize(cross(dFdx(w),dFdy(w)));
          for(int i=0;i<${PULSES};i++){ float d = distance(w,pulse[i].xyz), back = pulse[i].w - d; if(pulse[i].w<0. || back<0.) continue;
            float power = 1.-smoothstep(45.,95.,pulse[i].w);
            l += (exp(-back*1.4)*2.2 + exp(-back*.055)*.55)*power*(1.-smoothstep(50.,85.,d)); }
          float face = .35+.65*abs(dot(N,normalize(cameraPosition-w)));
          float lines = smoothstep(.9,1.,sin(w.z*2.2+sin(w.x+w.y)*.8))*.5;
          vec3 far = mix(c, vec3(.45,.15,.95), smoothstep(10.,60.,distance(w,bat)));
          gl_FragColor = vec4(far*(l*face*(.55+lines)),1.); }`
    });
}
const local = (x, y, z) => g.v(x + bendX(z), y + bendY(z), z);

function buildSection(z0) {
    const L = 40, geo = new THREE.CylinderGeometry(caveR + 1.6, caveR + 1.6, L, 22, 16, true); geo.rotateX(Math.PI / 2);
    const p = geo.attributes.position;
    for (let i = 0; i < p.count; i++) {
        const z = p.getZ(i) + z0 - L / 2, a = Math.atan2(p.getY(i), p.getX(i)), wob = 1 + 0.13 * Math.sin(a * 3 + z * 0.4) + 0.08 * Math.sin(a * 5 - z * 0.3);
        p.setXYZ(i, Math.cos(a) * (caveR + 1.6) * wob + bendX(z), Math.sin(a) * (caveR + 1.6) * wob + bendY(z), z);
    }
    const parts = [new THREE.Mesh(geo, s.rock)], things = [];
    const hard = Math.min(1, -z0 / 900), n = z0 > -60 ? 0 : 2 + Math.round(hard * 2);
    for (let i = 0; i < n; i++) {
        const z = z0 - 4 - i * (L - 4) / n - g.rand(4), kind = g.int(0, 2), x = g.rand(-4.5, 4.5), r = g.rand(1.1, 1.7);
        let y0 = -9, y1 = 9;
        if (kind === 0) y0 = g.rand(-2, 2); else if (kind === 1) y1 = g.rand(-2, 2);
        const h = y1 - y0, geo2 = kind === 2 ? new THREE.CylinderGeometry(r, r * 1.3, h, 9, 5) : new THREE.ConeGeometry(r * 1.4, h, 9, 5);
        const m = new THREE.Mesh(geo2, s.stone); m.position.copy(local(x, (y0 + y1) / 2, z)); if (kind === 0) m.rotation.x = Math.PI;
        parts.push(m); things.push({ type: 'rock', x, z, r: r * 1.05, y0, y1, kind });
    }
    for (let i = 0; i < 3; i++) {
        const x = g.rand(-4, 4), y = g.rand(-4, 4), z = z0 - g.rand(L);
        if (things.some(t => t.type === 'rock' && Math.abs(t.z - z) < 3 && Math.abs(t.x - x) < 2.5)) continue;
        const moth = new THREE.Group(), body = new THREE.Mesh(new THREE.SphereGeometry(0.22, 10, 8), s.mothMat);
        const wing = new THREE.CircleGeometry(0.45, 10), a = new THREE.Mesh(wing, s.mothMat), b = new THREE.Mesh(wing, s.mothMat);
        a.position.x = 0.38; b.position.x = -0.38; moth.add(body, a, b); moth.position.copy(local(x, y, z));
        parts.push(moth); things.push({ type: 'moth', x, y, z, m: moth, a, b });
    }
    parts.forEach(m => g.add(m));
    s.sections.push({ z0, L, parts, things });
}
function ping() {
    if (s.energy < 1) { g.sfx('tick', -12); return; }
    s.energy--; s.uniform.value[s.next].set(s.pos.x, s.pos.y, s.pos.z, 0); s.next = (s.next + 1) % PULSES;
    g.note(1900, .12, 'sine', .16, 0, .4); g.note(1900, .1, 'sine', .05, .25, .4); g.note(1900, .1, 'sine', .02, .5, .4);
}
Arcade({
    title: 'Echo Bat', about: 'You are a bat in a pitch-black cave. Call out, and the echo paints the walls for a moment. Eat moths to keep your voice.',
    controls: [['Arrows / WASD', 'Fly'], ['Space / click', 'Call out']], pad: ['stick', 'Space:Call'],
    accent: '#7ef0ff', sky: ['#010106', '#010106'], fov: 72, bloom: 0.55, bloomAt: 0.55,
    start() {
        s.uniform = { value: Array.from({ length: PULSES }, () => new THREE.Vector4(0, 0, 0, -1)) }; s.bat = { value: g.v() };
        s.rock = echoMaterial('#23c9e8'); s.stone = echoMaterial('#ff4f9a'); s.mothMat = echoMaterial('#ffc94a', 0.35);
        Object.assign(s, { z: 0, x: 0, y: 0, vx: 0, vy: 0, lives: 3, energy: 5, next: 0, safe: 0, sections: [], pos: g.v(), eaten: 0 });
        s.model = g.group(); const bm = new THREE.MeshBasicMaterial({ color: '#2b2350', side: THREE.DoubleSide });
        s.model.add(new THREE.Mesh(new THREE.SphereGeometry(0.28, 12, 10), bm));
        s.wings = [1, -1].map(k => { const sh = new THREE.Shape(); sh.moveTo(0, .15); sh.lineTo(k * .8, .45); sh.lineTo(k * 1.4, .1); sh.lineTo(k * 1.05, -.05); sh.lineTo(k * .8, -.3); sh.lineTo(k * .45, -.08); sh.lineTo(0, -.25); const m = new THREE.Mesh(new THREE.ShapeGeometry(sh), bm); s.model.add(m); return m; });
        [-.12, .12].forEach(x => { const e = new THREE.Mesh(new THREE.ConeGeometry(.08, .25, 6), bm); e.position.set(x, .3, 0); s.model.add(e); });
        g.add(s.model); for (let i = 0; i < 4; i++) buildSection(-i * 40);
        s.uniform.value[0].set(0, 0, 4, 0); s.next = 1; g.camera.position.set(0, 1, 8);
        s.uniform.value[0].w = g.state === 'play' ? 0 : 32;
        this.update(0, 0);
    },
    key(c) { if (c === 'Space') ping(); }, down() { ping(); },
    update(dt, t) {
        const a = g.axis(), speed = 13 + Math.min(11, -s.z / 130);
        s.vx = g.ease(s.vx, a.x * 10, 6, dt); s.vy = g.ease(s.vy, a.y * 10, 6, dt);
        s.x += s.vx * dt; s.y += s.vy * dt; s.z -= speed * dt; s.safe -= dt;
        const r = Math.hypot(s.x, s.y); let bump = false; if (r > caveR - 1) { s.x *= (caveR - 1) / r; s.y *= (caveR - 1) / r; }
        s.pos.copy(local(s.x, s.y, s.z)); s.bat.value.copy(s.pos);
        s.uniform.value.forEach(u => { if (u.w >= 0) { u.w += 42 * dt; if (u.w > 100) u.w = -1; } });
        s.energy = Math.min(6, s.energy + dt * 0.42);
        for (const sec of s.sections) for (const o of sec.things) {
            if (o.dead) continue;
            if (o.type === 'moth') {
                o.a.rotation.y = Math.sin(t * 22) * 1; o.b.rotation.y = -o.a.rotation.y;
                if (Math.abs(o.z - s.z) < 1.4 && Math.hypot(o.x - s.x, o.y - s.y) < 1.5) { o.dead = true; g.remove(o.m); s.eaten++; g.score += 25; s.energy = Math.min(6, s.energy + 1.5); g.burst(o.m.position, '#ffc94a', 14, { gravity: 0 }); g.sfx('coin', s.eaten % 8); }
            } else if (s.safe <= 0 && Math.abs(o.z - s.z) < o.r * .8 && s.y > o.y0 - .2 && s.y < o.y1 + .2) {
                const k = o.kind === 2 ? 1 : o.kind === 0 ? (s.y - o.y0) / (o.y1 - o.y0) : (o.y1 - s.y) / (o.y1 - o.y0);
                if (Math.abs(o.x - s.x) < o.r * Math.max(.2, k) + .25) bump = true;
            }
        }
        if (bump) { s.lives--; s.safe = 1.6; g.shake(1); g.sfx('hit'); g.burst(s.pos, '#ff4f9a', 24, { gravity: 0 }); s.uniform.value[s.next].set(s.pos.x, s.pos.y, s.pos.z, 0); s.next = (s.next + 1) % PULSES; }
        while (s.sections[0].z0 - s.sections[0].L > s.z + 14) { s.sections.shift().parts.forEach(g.remove); }
        const last = s.sections[s.sections.length - 1]; if (last.z0 - last.L > s.z - 130) buildSection(last.z0 - last.L);
        s.model.position.copy(s.pos); s.model.rotation.set(s.vy * .05, 0, -s.vx * .06); s.model.visible = s.safe <= 0 || Math.sin(t * 30) > 0;
        s.wings[0].rotation.y = Math.sin(t * 16) * .7; s.wings[1].rotation.y = -s.wings[0].rotation.y;
        const cz = s.z + 7, cam = local(s.x * .75, s.y * .75 + 1, cz); g.camera.position.copy(cam); g.camera.lookAt(local(s.x * .6, s.y * .6, s.z - 14));
        g.dist = Math.floor(-s.z / 10);
        g.hud({ Score: g.score + g.dist, Voice: '●'.repeat(Math.floor(s.energy)) + '○'.repeat(6 - Math.floor(s.energy)), Lives: s.lives });
        if (s.lives <= 0) { g.score += g.dist; g.over({ title: 'The cave wins', text: `${s.eaten} moths eaten, ${g.dist} metres flown.` }); }
    }
});

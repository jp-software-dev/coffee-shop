/* Sección 2: carrusel 3D de seis bolsas en anillo, con línea luminosa y revelado circular */

import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { DecalGeometry } from 'three/addons/geometries/DecalGeometry.js';
import { clamp, lerp, seg, smooth, eio, eout, knots, reducedMotion, smallScreen, loadImage, breathe, ASSETS } from './utils.js';

const STEP = Math.PI / 3;
const BASE = -266;
const LANDING = 1.53;

/* notas, color de bolsa, color de etiqueta, tinta, tinta sobre la etiqueta */
const PRODUCTS = [
    ['Cerrado · Cacao / Avellana', '#4A3427', '#C9A27E', '#F2E6D6', '#2F2219'],
    ['Sidamo · Durazno / Jazmín', '#6B4A35', '#A8613A', '#F2E4D2', '#F6EADB'],
    ['Antioquia · Toffee', '#EDE3D3', '#5C5B42', '#2F2219', '#EFE7DA'],
    ['Huila · Caramelo', '#D9C6B2', '#9A5A35', '#2F2219', '#F3E6D6'],
    ['Tarrazú · Miel / Cítricos', '#B9946F', '#4F3424', '#2F2219', '#F2E4D2'],
    ['Yirgacheffe · Bergamota', '#E3D3BF', '#7A4B30', '#2F2219', '#F3E6D6']
];

const BEANS = [
    { x: 310, y: 122, w: 76, crop: [71, 120, 186, 168] },
    { x: 962, y: 170, w: 64, crop: [2333, 898, 246, 184] },
    { x: 900, y: 612, w: 138, crop: [71, 120, 186, 168], blur: 5 }
];

const mod = (n) => ((n % 6) + 6) % 6;

function labelTexture([notes, , label, ink, labelInk]) {
    const c = document.createElement('canvas');
    c.width = 512;
    c.height = 600;
    const ctx = c.getContext('2d');
    ctx.fillStyle = ink;
    ctx.font = '800 132px Fraunces, Georgia, serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('CAFÉ', 256, 150, 450);
    ctx.fillText('RÚSTICO', 256, 262, 450);

    ctx.fillStyle = label;
    ctx.beginPath();
    ctx.roundRect(60, 372, 392, 158, 10);
    ctx.fill();

    const [name, flavors] = notes.split(' · ');
    ctx.fillStyle = labelInk;
    ctx.font = '600 34px Manrope, sans-serif';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'alphabetic';
    ctx.fillText(name, 86, 436, 270);
    ctx.fillText(flavors, 86, 482, 270);

    ctx.strokeStyle = labelInk;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(404, 451, 32, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(404, 451, 15, 0.4 * Math.PI, 1.7 * Math.PI);
    ctx.stroke();

    const texture = new THREE.CanvasTexture(c);
    texture.colorSpace = THREE.SRGBColorSpace;
    texture.anisotropy = 8;
    return texture;
}

/* Escala el modelo a la altura pedida y lo apoya en su base, centrado */
function standing(object, height) {
    const root = new THREE.Group();
    const box = new THREE.Box3().setFromObject(object);
    const size = box.getSize(new THREE.Vector3());
    const center = box.getCenter(new THREE.Vector3());
    const scale = height / size.y;
    const inner = new THREE.Group();
    inner.scale.setScalar(scale);
    inner.position.set(-center.x * scale, -box.min.y * scale, -center.z * scale);
    inner.add(object);
    root.add(inner);
    return { root, size: size.multiplyScalar(scale) };
}

/* Copia del modelo con materiales propios, para controlar su opacidad por separado */
function cloneWithMaterials(source, materials, tune) {
    const copy = source.clone(true);
    copy.traverse((o) => {
        if (!o.isMesh) return;
        o.material = o.material.clone();
        o.material.transparent = true;
        o.material.side = THREE.FrontSide;
        tune?.(o.material);
        materials.push(o.material);
    });
    return copy;
}

const setOpacity = (group, materials, value) => {
    group.visible = value > 0.01;
    materials.forEach((m) => { m.opacity = value; });
};

/* Línea luminosa que envuelve la bolsa central */
function createOrbit() {
    const V = (x, y, z) => new THREE.Vector3(x, y, z);
    const points = [V(-1000, 72, -600), V(-720, 64, -320), V(-440, 42, -100), V(-235, 56, 10)];
    const matrix = new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(0.98, 0, -0.2)).setPosition(-30, -112, 0);
    for (let a = -0.62 * Math.PI; a >= -2.56 * Math.PI; a -= 0.1) {
        points.push(V(285 * Math.cos(a), 0, 200 * Math.sin(a)).applyMatrix4(matrix));
    }
    points.push(V(250, 34, -30), V(430, -22, -130), V(660, -120, -390), V(960, -200, -640));
    const curve = new THREE.CatmullRomCurve3(points, false, 'centripetal');

    const shared = { lo: { value: 0 }, hi: { value: 0 }, time: { value: 0 } };
    const group = new THREE.Group();
    const layers = [[2.4, 0xFFF7EC, 1], [6, 0xF4BE86, 0.45], [13, 0xE9A867, 0.16]].map(([radius, hex, op]) => {
        const rgb = new THREE.Vector3((hex >> 16 & 255) / 255, (hex >> 8 & 255) / 255, (hex & 255) / 255);
        const material = new THREE.ShaderMaterial({
            transparent: true,
            depthWrite: false,
            uniforms: { ...shared, color: { value: rgb }, op: { value: op } },
            vertexShader: 'varying float u; void main() { u = uv.x; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
            fragmentShader: `
                uniform float lo, hi, time, op;
                uniform vec3 color;
                varying float u;
                void main() {
                    float vis = smoothstep(lo, lo + .02, u) * (1. - smoothstep(hi - .004, hi, u));
                    float ends = smoothstep(0., .07, u) * (1. - smoothstep(.9, 1., u));
                    float flow = .62 + .38 * pow(.5 + .5 * sin((3. * u - .32 * time) * 6.28318), 5.);
                    float drawing = step(.002, hi) * step(hi, .998) * step(u, hi);
                    float head = exp(-pow((hi - u) * 70., 2.)) * drawing;
                    float a = op * (vis * ends * flow + 1.6 * head);
                    if (a < .003) discard;
                    gl_FragColor = vec4(color + .4 * head, a);
                }`
        });
        const mesh = new THREE.Mesh(new THREE.TubeGeometry(curve, 900, radius, 10, false), material);
        mesh.renderOrder = 3;
        mesh.frustumCulled = false;
        group.add(mesh);
        return { material, op };
    });
    return { group, shared, layers };
}

export async function createRing({ section, onNav }) {
    const $ = (sel) => section.querySelector(sel);
    const canvas = $('.ring-canvas');
    const svg = $('.ring-labels');
    const pager = $('.ring-pager');
    const cta = $('.ring-cta');
    const beansBox = $('.ring-beans');

    const renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true });
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.outputColorSpace = THREE.SRGBColorSpace;

    const scene = new THREE.Scene();
    const pmrem = new THREE.PMREMGenerator(renderer);
    scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environmentIntensity = 0.9;
    await breathe();
    const key = new THREE.DirectionalLight('#fff3e4', 1.6);
    key.position.set(-300, 600, 700);
    scene.add(key);

    const camera = new THREE.PerspectiveCamera(24, 1, 10, 30000);
    const carousel = new THREE.Group();
    scene.add(carousel);
    await breathe();
    const orbit = createOrbit();
    carousel.add(orbit.group);

    await Promise.all([
        document.fonts.load('800 132px Fraunces'),
        document.fonts.load('600 34px Manrope')
    ]).catch(() => {});

    const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
    const [bagGltf, cupGltf] = await Promise.all([loader.loadAsync(ASSETS.bag), loader.loadAsync(ASSETS.cup)]);
    await breathe();
    const bagTemplate = standing(bagGltf.scene, 470);
    const cupTemplate = standing(cupGltf.scene, 118);
    bagTemplate.root.updateMatrixWorld(true);

    let bagMesh = null;
    bagTemplate.root.traverse((o) => { if (o.isMesh && !bagMesh) bagMesh = o; });
    const { x: bw, y: bh, z: bd } = bagTemplate.size;
    const decal = new DecalGeometry(bagMesh, new THREE.Vector3(0, 0.345 * bh, bd / 2), new THREE.Euler(),
        new THREE.Vector3(0.78 * bw, 0.52 * bh, 1.4 * bd));
    await breathe();

    const items = PRODUCTS.map((product) => {
        const group = new THREE.Group();
        const pivot = new THREE.Group();
        const bagMaterials = [];
        const bag = cloneWithMaterials(bagTemplate.root, bagMaterials, (m) => {
            m.color.set(product[1]).multiplyScalar(1.12);
            m.roughness = 0.78;
        });
        const labelMaterial = new THREE.MeshStandardMaterial({
            map: labelTexture(product), transparent: true, depthWrite: false, roughness: 0.8,
            polygonOffset: true, polygonOffsetFactor: -4
        });
        bagMaterials.push(labelMaterial);
        pivot.add(bag, new THREE.Mesh(decal, labelMaterial));
        group.add(pivot);

        const cups = (list) => {
            const holder = new THREE.Group();
            const materials = [];
            list.forEach(([x, z, s, ry]) => {
                const cup = cloneWithMaterials(cupTemplate.root, materials);
                cup.position.set(x, 0, z);
                cup.scale.setScalar(s);
                cup.rotation.y = ry;
                holder.add(cup);
            });
            group.add(holder);
            return { holder, materials };
        };
        const left = cups([[60, 330, 1.0, 0.3], [225, 270, 1.04, -0.15]]);
        const right = cups([[30, 250, 1.06, -0.5]]);
        carousel.add(group);
        return { group, pivot, bagMaterials, left, right };
    });

    /* Estado */
    let active = 2;
    let W = 1, H = 1, RU = 1, OX = 0, OY = 0, small = false, rx = 720;
    let q = 0, tr = 6.94, L = 0;
    let shift = 0;              // desplazamiento del anillo durante un cambio, en radianes
    let move = null, queued = 0;
    let labelAlpha = 1, lineLo = 0, lineHi = 1;
    let clock = 0, last = null, raf = 0;

    const view = { spin: 0, labels: 0, nav: 0, ctaLine: 0, warm: 0 };
    const landed = () => q >= 0.995;
    /* Visible: ya empezó el revelado y al menos un cuarto de la sección está en pantalla */
    const onScreen = () => {
        const { top, bottom } = section.getBoundingClientRect();
        return q > 0 && bottom > section.clientHeight * 0.25 && top < window.innerHeight * 0.75;
    };

    /* Puntos de la página: etiquetas curvas, paginador y granos */
    const NS = 'http://www.w3.org/2000/svg';
    const el = (tag, attrs, parent) => {
        const node = document.createElementNS(NS, tag);
        Object.entries(attrs).forEach(([k, v]) => node.setAttribute(k, v));
        parent.appendChild(node);
        return node;
    };
    const defs = el('defs', {}, svg);
    const arcs = ['left', 'right'].map((side) => {
        const path = el('path', { id: `arc-${side}`, fill: 'none' }, defs);
        const lines = [0, 1].map(() => {
            const text = el('text', {}, svg);
            const textPath = el('textPath', { href: `#arc-${side}` }, text);
            return { textPath, tspan: el('tspan', {}, textPath) };
        });
        return { side, path, lines };
    });

    const dots = PRODUCTS.map((p, i) => {
        const b = document.createElement('button');
        b.type = 'button';
        b.setAttribute('aria-label', `Ver café ${p[0].split(' · ')[0]}`);
        b.addEventListener('click', () => go(((i - active + 9) % 6) - 3));
        pager.appendChild(b);
        return b;
    });

    const beans = BEANS.map(() => beansBox.appendChild(document.createElement('div')));
    loadImage(ASSETS.pour).then((img) => {
        beans.forEach((b) => { b.style.backgroundImage = `url("${img.src}")`; });
    }).catch(() => {});

    function writeLabels() {
        arcs.forEach(({ side, lines }) => {
            const notes = PRODUCTS[mod(active + (side === 'left' ? -1 : 1))][0];
            const [first, second] = notes.split(' / ');
            const offsets = side === 'left' ? [[0, -12], [46, 14]] : [[0, -10], [40, 16]];
            lines.forEach(({ textPath, tspan }, i) => {
                tspan.textContent = i === 0 ? (second ? `${first} /` : first) : (second || '');
                textPath.setAttribute('startOffset', offsets[i][0] * RU);
                tspan.setAttribute('dy', offsets[i][1]);
            });
        });
        dots.forEach((d, i) => d.setAttribute('aria-current', i === active));
    }

    function layoutDom() {
        const X = (x) => x * RU + OX;
        const Y = (y) => y * RU + OY;
        const curves = small
            ? [[440, 150, 530, 92, 700, 84], [745, 84, 905, 92, 1010, 150]]
            : [[394, 352, 484, 288, 612, 278], [892, 306, 1012, 310, 1106, 398]];
        svg.setAttribute('viewBox', `0 0 ${W} ${H}`);
        arcs.forEach(({ path }, i) => {
            const [x0, y0, cx, cy, x1, y1] = curves[i];
            path.setAttribute('d', `M${X(x0)},${Y(y0)} Q${X(cx)},${Y(cy)} ${X(x1)},${Y(y1)}`);
        });
        svg.style.fontSize = `${Math.max(12, (small ? 25 : 23) * RU)}px`;

        BEANS.forEach((bean, i) => {
            const [cx, cy, cw, ch] = bean.crop;
            const scale = bean.w * RU / cw;
            Object.assign(beans[i].style, {
                left: `${X(bean.x)}px`,
                top: `${Y(bean.y)}px`,
                width: `${cw * scale}px`,
                height: `${ch * scale}px`,
                backgroundSize: `${2688 * scale}px ${1520 * scale}px`,
                backgroundPosition: `${-cx * scale}px ${-cy * scale}px`,
                filter: bean.blur ? `blur(${bean.blur * RU}px)` : '',
                display: small && bean.blur ? 'none' : ''
            });
        });
        section.style.setProperty('--r', `${RU}px`);
        section.style.setProperty('--ox', `${OX}px`);
        section.style.setProperty('--oy', `${OY}px`);
        writeLabels();
    }

    function resize() {
        W = section.clientWidth;
        H = section.clientHeight;
        small = smallScreen.matches;
        rx = small ? 520 : 720;
        if (small) {
            RU = Math.min(W / 620, H / 960);
            const links = document.querySelector('.site-nav .nav-links');
            const linksBottom = links.offsetTop + links.offsetHeight;
            OY = Math.max(H / 2 - 440 * RU, linksBottom + 14 - 52 * RU);
            OX = (W - 1440 * RU) / 2;
        } else {
            RU = Math.min(W / 1440, H / 728);
            OX = (W - 1440 * RU) / 2;
            OY = (H - 728 * RU) / 2;
        }
        renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
        renderer.setSize(W, H, false);

        const d = (H / RU / 2) / Math.tan(THREE.MathUtils.degToRad(12));
        const fcx = (W / 2 - OX) / RU - 720;
        const fcy = 364 - (H / 2 - OY) / RU;
        camera.aspect = W / H;
        camera.position.set(fcx, fcy + 40, d);
        camera.lookAt(fcx, fcy, 0);
        camera.updateProjectionMatrix();
        camera.updateMatrixWorld();
        layoutDom();
        apply();
    }

    /* Coloca bolsas, línea, textos y revelado según el estado actual */
    function apply() {
        const sp = view.spin;
        const offset = -active * STEP - STEP * (1 - sp) + shift;
        const switching = move ? Math.sin(Math.PI * move.k) : 0;

        items.forEach((item, i) => {
            let theta = i * STEP + offset;
            theta = Math.atan2(Math.sin(theta), Math.cos(theta));
            const centre = 1 - smooth(clamp((Math.abs(theta) - 0.35) / 0.5));
            const visibility = smooth(clamp((Math.cos(theta) + 0.35) / 0.55));
            item.group.position.set(rx * Math.sin(theta), BASE, 1190 * (Math.cos(theta) - 1));

            let yaw = -theta * 0.22;
            yaw += Math.sin(Math.PI * sp) * (Math.PI / 2) * Math.sign(theta) * centre;
            if (move && Math.abs(theta) < STEP / 2) yaw += switching * (Math.PI / 2) * -Math.sign(move.steps);
            item.pivot.rotation.y = yaw;

            setOpacity(item.group, item.bagMaterials, visibility);
            const side = (1 - centre) * visibility;
            setOpacity(item.left.holder, item.left.materials, theta < 0 ? side : 0);
            setOpacity(item.right.holder, item.right.materials, theta > 0 ? side : 0);
        });

        carousel.position.y = -560 * (1 - eout(seg(tr, 8.30, 8.66)));

        const hi = reducedMotion ? 1
            : L > 0 ? lerp(0.3, 1, eio(seg(L, 0, 0.55))) : 0.3 * smooth(seg(tr, 8.70, 9.0));
        orbit.shared.hi.value = Math.min(hi, lineHi);
        orbit.shared.lo.value = lineLo;
        orbit.shared.time.value = clock;
        orbit.layers.forEach((l) => { l.material.uniforms.op.value = l.op * lerp(0.7, 1, view.warm); });

        renderer.toneMappingExposure = lerp(0.62, 1, view.warm);
        const mix = (a, b) => Math.round(lerp(a, b, view.warm));
        section.style.backgroundColor = `rgb(${mix(217, 242)}, ${mix(206, 236)}, ${mix(193, 228)})`;
        svg.style.opacity = view.labels * labelAlpha;
        pager.style.opacity = view.labels;
        cta.style.opacity = view.ctaLine;
        cta.style.setProperty('--fill', view.warm);
        section.style.setProperty('--bean', lerp(0.55, 1, view.warm));
        section.inert = !landed();

        /* Revelado circular, centrado en la bolsa del medio */
        let clip;
        if (reducedMotion) clip = q > 0.5 ? 'none' : 'circle(0px)';
        else if (landed()) clip = 'none';
        else {
            const full = Math.hypot(W, H) / 2 + 40;
            const radius = Math.max(0, knots([[8.30, 0], [8.38, 0.09 * W], [8.50, 0.12 * W], [8.62, 0.20 * W],
                [8.74, 0.32 * W], [8.86, 0.45 * W], [9.00, full]], tr));
            const p = new THREE.Vector3(0, BASE + 235, 0).project(camera);
            clip = `circle(${radius}px at ${(p.x + 1) / 2 * W}px ${(1 - p.y) / 2 * H}px)`;
        }
        section.style.clipPath = clip;

        if (tr >= 8.30) onNav(view.nav);
        if (onScreen()) renderer.render(scene, camera);
    }

    /* Un solo ciclo que corre únicamente mientras algo se mueve */
    function tick(now) {
        raf = 0;
        const dt = last === null ? 0 : Math.min(0.05, (now - last) / 1000);
        last = now;
        clock += dt;

        const goal = landed() ? LANDING : 0;
        if (reducedMotion) L = goal;
        else if (L < goal) L = Math.min(goal, L + dt);
        else if (L > goal) L = Math.max(goal, L - dt * 4.12);
        view.spin = eio(seg(L, 0, 0.60));
        view.labels = smooth(seg(L, 0.40, 0.70));
        view.nav = smooth(seg(L, 0.60, 0.80));
        view.ctaLine = smooth(seg(L, 0.70, 0.83));
        view.warm = eio(seg(L, 1.17, LANDING));

        if (move) stepMove(dt);
        apply();

        if (L !== goal || move || (onScreen() && !reducedMotion && tr >= 8.70)) request();
        else last = null;
    }

    function request() {
        if (!raf) raf = requestAnimationFrame(tick);
    }

    function stepMove(dt) {
        move.t += dt * 1000;
        const k = reducedMotion ? 1 : clamp(move.t / (600 * Math.sqrt(Math.abs(move.steps))));
        move.k = k;
        if (k >= 0.45 && !move.swapped) {
            move.swapped = true;
            active = mod(active + move.steps);
            writeLabels();
        }
        /* El anillo gira y, al cambiar el índice activo, se compensa el desplazamiento */
        shift = -STEP * move.steps * eio(k) + (move.swapped ? STEP * move.steps : 0);
        labelAlpha = k < 0.45 ? 1 - smooth(seg(k, 0, 0.3)) : smooth(seg(k, 0.55, 0.85));
        if (k < 0.45) { lineLo = eio(k / 0.45); lineHi = 1; }
        else { lineLo = 0; lineHi = eio(seg(k, 0.45, 1)); }

        if (k >= 1) {
            move = null;
            shift = 0;
            labelAlpha = 1;
            lineLo = 0;
            lineHi = 1;
            const next = queued;
            queued = 0;
            if (next) go(next);
        }
    }

    function go(steps) {
        if (!steps || !landed()) return;
        if (move) { queued = steps; return; }
        move = { steps, t: 0, k: 0, swapped: false };
        last = null;
        request();
    }

    /* Arrastre, clic en los tercios laterales y flechas. La rueda siempre desplaza la página */
    let drag = null;
    canvas.addEventListener('pointerdown', (e) => { drag = { x: e.clientX, used: false }; });
    canvas.addEventListener('pointermove', (e) => {
        if (!drag || drag.used || Math.abs(e.clientX - drag.x) < 60) return;
        drag.used = true;
        go(e.clientX < drag.x ? 1 : -1);
    });
    canvas.addEventListener('pointerup', (e) => {
        if (drag && !drag.used && Math.abs(e.clientX - drag.x) < 8) {
            const x = e.clientX / W;
            if (x < 1 / 3) go(-1);
            else if (x > 2 / 3) go(1);
        }
        drag = null;
    });
    canvas.addEventListener('pointercancel', () => { drag = null; });
    window.addEventListener('keydown', (e) => {
        if (e.target.closest?.('input, textarea, select') || !onScreen()) return;
        if (e.key === 'ArrowLeft') go(-1);
        else if (e.key === 'ArrowRight') go(1);
    });

    function setProgress(nextQ, nextTr) {
        q = nextQ;
        tr = nextTr;
        request();
    }

    resize();

    /* Compila sombreadores y sube texturas al cargar; si no, todo eso ocurre de golpe al aparecer */
    renderer.debug.checkShaderErrors = false;
    await renderer.compileAsync(scene, camera);
    const hidden = [];
    const maps = new Set();
    scene.traverse((o) => {
        if (!o.visible) { hidden.push(o); o.visible = true; }
        if (o.material?.map) maps.add(o.material.map);
    });
    for (const map of maps) {
        await breathe();
        renderer.initTexture(map);
    }
    /* Primero solo la línea y después todo, para no estrenar los sombreadores en el mismo cuadro */
    items.forEach((item) => { item.group.visible = false; });
    await breathe();
    renderer.render(scene, camera);
    items.forEach((item) => { item.group.visible = true; });
    await breathe();
    renderer.render(scene, camera);
    renderer.clear();
    hidden.forEach((o) => { o.visible = false; });

    return { setProgress, resize };
}

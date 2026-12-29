/* Etiquetas 3D: barras rectas que salen del vórtice como radios y apuntan al centro de la pantalla */

import * as THREE from 'three';
import { lerp, seg, smooth, eout, breathe } from './utils.js';

/* texto, ángulo en pantalla, distancia interior y exterior, cuánto se acerca el extremo, ancho */
const BARS = [
    ['CREMA ATIGRADA', 17.7, 113, 226, -400, 42],
    ['ORIGEN ÚNICO', 4.0, 239, 370, -350, 36],
    ['PROCESO NATURAL', -170.4, 198, 351, -380, 40],
    ['TOSTADO 48 H', -27.0, 171, 346, -360, 40],
    ['', 154, 199, 370, -250, 9],
    ['', -10, 60, 120, -250, 8],
    ['', 75, 70, 150, -250, 7]
];

function barTexture(text, len, width) {
    const c = document.createElement('canvas');
    const W = c.width = 2048;
    const H = c.height = Math.max(24, Math.round(W * width / len));
    const ctx = c.getContext('2d');
    const gradient = ctx.createLinearGradient(0, 0, W, 0);
    gradient.addColorStop(0, 'rgba(62,43,31,0)');
    gradient.addColorStop(0.03, 'rgba(62,43,31,.96)');
    gradient.addColorStop(0.97, 'rgba(58,40,29,.96)');
    gradient.addColorStop(1, 'rgba(58,40,29,0)');
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = 'rgba(255,240,220,.10)';
    ctx.fillRect(0, 0, W, Math.max(2, 0.04 * H));
    if (text) {
        ctx.font = `400 ${Math.round(0.72 * H)}px Anton, Impact, sans-serif`;
        if ('letterSpacing' in ctx) ctx.letterSpacing = `${Math.round(0.03 * H)}px`;
        ctx.fillStyle = '#EEDFCB';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(text, W / 2, 0.54 * H, 0.9 * W);
    }
    const texture = new THREE.CanvasTexture(c);
    texture.colorSpace = THREE.SRGBColorSpace;
    texture.anisotropy = 8;
    return texture;
}

export async function createTags(canvas) {
    await document.fonts.load('400 40px Anton').catch(() => {});

    const renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true });
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(34, 1, 1, 20000);
    let w = 1, h = 1, squash = 1;

    const bars = BARS.map(([text, angle, rf, rn, dn, width]) => {
        const geometry = new THREE.BufferGeometry();
        geometry.setAttribute('position', new THREE.BufferAttribute(new Float32Array(12), 3));
        geometry.setAttribute('uv', new THREE.BufferAttribute(new Float32Array([0, 1, 0, 0, 1, 1, 1, 0]), 2));
        geometry.setIndex([0, 1, 2, 1, 3, 2]);
        const map = barTexture(text, Math.hypot(rn - rf, dn), width);
        const mesh = new THREE.Mesh(geometry, new THREE.MeshBasicMaterial({
            map, transparent: true, side: THREE.DoubleSide, depthWrite: false, toneMapped: false
        }));
        mesh.frustumCulled = false;
        scene.add(mesh);
        return { angle: angle * Math.PI / 180, rf, rn, dn, width, geometry, map };
    });

    const A = new THREE.Vector3(), B = new THREE.Vector3(), D = new THREE.Vector3();
    const N = new THREE.Vector3(), Wv = new THREE.Vector3(), P = new THREE.Vector3();
    const project = (v) => P.copy(v).project(camera).clone();

    function resize() {
        w = canvas.clientWidth;
        h = canvas.clientHeight;
        const portrait = w < 0.9 * h;
        squash = portrait ? 0.62 : 1;
        camera.fov = portrait ? 50 : 34;
        camera.aspect = w / h;
        renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
        renderer.setSize(w, h, false);
    }

    function render(t, vortexShift) {
        const visible = t > 6.30 && t < 7.30;
        canvas.style.opacity = visible ? smooth(seg(t, 6.30, 6.42)) * (1 - smooth(seg(t, 6.94, 7.25))) : 0;
        canvas.style.visibility = visible ? 'visible' : 'hidden';
        if (!visible) return;

        let Z;
        if (t < 6.62) Z = lerp(2600, 1150, eout(seg(t, 6.32, 6.62)));
        else if (t < 6.94) Z = lerp(1150, 700, seg(t, 6.62, 6.94));
        else Z = lerp(700, 380, seg(t, 6.94, 7.30));
        const spin = (t - 6.6) * 0.35;

        camera.setViewOffset(w, h, -vortexShift * w, 0, w, h);
        camera.updateProjectionMatrix();
        camera.updateMatrixWorld();

        bars.forEach((bar) => {
            const a = bar.angle + spin;
            const cos = Math.cos(a) * squash, sin = Math.sin(a);
            A.set(cos * bar.rf, sin * bar.rf, -Z);
            B.set(cos * bar.rn, sin * bar.rn, -(Z + bar.dn));
            D.subVectors(B, A).normalize();
            N.addVectors(A, B).multiplyScalar(-0.5).normalize();
            Wv.crossVectors(D, N).normalize().multiplyScalar(bar.width / 2);

            const pos = bar.geometry.attributes.position;
            pos.setXYZ(0, A.x + Wv.x, A.y + Wv.y, A.z + Wv.z);
            pos.setXYZ(1, A.x - Wv.x, A.y - Wv.y, A.z - Wv.z);
            pos.setXYZ(2, B.x + Wv.x, B.y + Wv.y, B.z + Wv.z);
            pos.setXYZ(3, B.x - Wv.x, B.y - Wv.y, B.z - Wv.z);
            pos.needsUpdate = true;

            /* El texto siempre se lee de izquierda a derecha y derecho */
            const flipU = project(B).x < project(A).x;
            const flipV = project(P.copy(A).add(Wv).clone()).y < project(P.copy(A).sub(Wv).clone()).y;
            bar.map.repeat.set(flipU ? -1 : 1, flipV ? -1 : 1);
            bar.map.offset.set(flipU ? 1 : 0, flipV ? 1 : 0);
        });
        renderer.render(scene, camera);
    }

    resize();

    /* Igual que el carrusel: se prepara antes de la primera aparición */
    renderer.debug.checkShaderErrors = false;
    for (const bar of bars) {
        await breathe();
        renderer.initTexture(bar.map);
    }
    await renderer.compileAsync(scene, camera);

    return { render, resize };
}

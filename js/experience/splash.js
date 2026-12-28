/* Splash de 2.05 s: una gota ámbar, el chorro que la rodea en espiral y el anillo que estalla mostrando la página */

import { clamp, lerp, seg, smooth, knots, loadImage, lockScroll, ASSETS } from './utils.js';

const END = 2.05;
const LINGER = 2.5;      // el lienzo, ya transparente, sigue vivo mientras terminan las entradas
const PHI0 = -Math.PI / 2 - 0.7;
const UEND = 3.05 * Math.PI + 0.4;
const U_START = -1.2;
const RADIUS_KNOTS = [[1.16, 0.157], [1.24, 0.383], [1.32, 0.436], [1.40, 0.523], [1.48, 0.575],
    [1.56, 0.784], [1.64, 0.871], [1.80, 1.08], [2.05, 1.40]];

/* Generador con semilla: todas las cargas se ven igual */
const seeded = (seed) => () => (seed = (seed * 16807) % 2147483647) / 2147483647;

export function playSplash(canvas, onHandoff, onIdle) {
    const ctx = canvas.getContext('2d');
    const rnd = seeded(7);
    const tailDrops = Array.from({ length: 12 }, () => ({
        u: rnd() * 1.4, v: 0.3 + rnd() * 0.7, s: 0.05 + rnd() * 0.08, j: rnd() - 0.5
    }));
    const ringDrops = Array.from({ length: 34 }, () => ({
        a: rnd() * Math.PI * 2, v: 0.25 + rnd() * 0.6, s: 0.06 + rnd() * 0.12, d: rnd() * 0.25
    }));

    let pour = null;
    loadImage(ASSETS.pour).then((img) => { pour = img; }).catch(() => {});

    let start = null;
    let handedOff = false;
    let W = 0, H = 0, dpr = 1;

    lockScroll(true);

    let finished = false;
    const finish = () => {
        finished = true;
        performance.mark('splash-fin');
        lockScroll(false);
        if (!handedOff) { handedOff = true; onHandoff(); }
    };

    /* Gota secundaria con su brillo */
    const blob = (x, y, s, angle) => {
        if (s <= 0) return;
        ctx.fillStyle = '#C98340';
        ctx.beginPath();
        ctx.ellipse(x, y, 1.35 * s, s, angle, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = 'rgba(255,236,206,.85)';
        ctx.beginPath();
        ctx.arc(x - 0.3 * s, y - 0.32 * s, 0.28 * s, 0, Math.PI * 2);
        ctx.fill();
    };

    /* Aspecto de líquido brillante: cuatro bandas desplazadas sobre el mismo recorrido */
    const liquid = (pts, closed) => {
        const n = pts.length;
        if (n < 2) return;
        const normals = pts.map((_, i) => {
            const a = pts[closed ? (i - 1 + n) % n : Math.max(0, i - 1)];
            const b = pts[closed ? (i + 1) % n : Math.min(n - 1, i + 1)];
            const dx = b.x - a.x, dy = b.y - a.y;
            const len = Math.hypot(dx, dy) || 1;
            return { x: -dy / len, y: dx / len };
        });
        const maxW = Math.max(...pts.map((p) => p.w));
        const bands = [
            [1, 0, '#8A4F22'], [0.86, -0.03, '#C98340'], [0.5, -0.1, '#E3A764'], [0.14, -0.24, 'rgba(255,236,206,.92)']
        ];
        bands.forEach(([scale, shift, color], band) => {
            const side = (sign) => pts.map((p, i) => {
                const o = sign * p.w / 2 * scale + shift * p.w;
                return [p.x + normals[i].x * o, p.y + normals[i].y * o];
            });
            const left = side(1);
            const right = side(-1).reverse();
            ctx.beginPath();
            if (closed) {
                [left, right].forEach((loop) => {
                    loop.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
                    ctx.closePath();
                });
            } else {
                left.concat(right).forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
                ctx.closePath();
            }
            ctx.fillStyle = color;
            ctx.shadowColor = 'rgba(0,0,0,.35)';
            ctx.shadowBlur = band === 0 ? 0.35 * maxW * dpr : 0;
            ctx.fill(closed ? 'evenodd' : 'nonzero');
        });
        ctx.shadowBlur = 0;
    };

    /* Dibuja la escena en el segundo t */
    const paint = (t) => {
        dpr = Math.min(window.devicePixelRatio || 1, 2);
        W = window.innerWidth;
        H = window.innerHeight;
        if (canvas.width !== Math.round(W * dpr) || canvas.height !== Math.round(H * dpr)) {
            canvas.width = Math.round(W * dpr);
            canvas.height = Math.round(H * dpr);
        }
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        ctx.clearRect(0, 0, W, H);

        const cx = W / 2, cy = H / 2;
        const diag = Math.hypot(W, H) / 2;
        const min = Math.min(W, H);
        const Rd = Math.min(Math.max(W * 0.06, min * 0.09), min * 0.11);
        const R = t < 1.16 ? 1.5 * Rd : Math.max(1.5 * Rd, knots(RADIUS_KNOTS, t) * diag);
        const ringW = t < 1.16 ? 0
            : lerp(0.5 * Rd, diag * lerp(0.12, 0.19, seg(t, 1.24, 1.9)), seg(t, 1.16, 1.24));
        const S = R / (1.5 * Rd);

        /* Pantalla oscura con un hueco dentro del anillo */
        const bgA = 1 - smooth(seg(t, 1.22, 1.55));
        if (bgA > 0) {
            ctx.fillStyle = '#1C130E';
            ctx.fillRect(0, 0, W, H);
            const vignette = ctx.createRadialGradient(cx, cy, 0.3 * diag, cx, cy, diag);
            vignette.addColorStop(0, 'rgba(0,0,0,0)');
            vignette.addColorStop(1, 'rgba(0,0,0,.35)');
            ctx.fillStyle = vignette;
            ctx.fillRect(0, 0, W, H);
            ctx.globalCompositeOperation = 'destination-out';
            if (t >= 1.16) {
                ctx.fillStyle = '#000';
                ctx.beginPath();
                ctx.arc(cx, cy, Math.max(0, R - ringW * 0.3), 0, Math.PI * 2);
                ctx.fill();
            }
            ctx.fillStyle = `rgba(0,0,0,${1 - bgA})`;
            ctx.fillRect(0, 0, W, H);
            ctx.globalCompositeOperation = 'source-over';
        }

        /* La gota central */
        const dropA = smooth(seg(t, 0, 0.25)) * (1 - smooth(seg(t, 1.16, 1.26)));
        if (dropA > 0) {
            ctx.save();
            ctx.globalAlpha = dropA;
            if (t < 0.25) ctx.filter = `blur(${(1 - t / 0.25) * 10}px)`;
            ctx.beginPath();
            ctx.arc(cx, cy, Rd, 0, Math.PI * 2);
            ctx.save();
            ctx.clip();
            ctx.fillStyle = '#D98A3E';
            ctx.fillRect(cx - Rd, cy - Rd, 2 * Rd, 2 * Rd);
            if (pour) {
                const h = 2.5 * Rd;
                const w = h * pour.width / pour.height;
                ctx.globalAlpha = dropA * 0.7;
                ctx.drawImage(pour, cx - 0.25 * w, cy - 0.5 * h, w, h);
                ctx.globalAlpha = dropA;
            }
            const shade = ctx.createRadialGradient(cx - 0.3 * Rd, cy - 0.35 * Rd, 0.1 * Rd, cx, cy, Rd);
            shade.addColorStop(0, 'rgba(255,205,140,.25)');
            shade.addColorStop(0.75, 'rgba(214,138,62,.35)');
            shade.addColorStop(1, 'rgba(150,80,30,.75)');
            ctx.fillStyle = shade;
            ctx.fillRect(cx - Rd, cy - Rd, 2 * Rd, 2 * Rd);
            ctx.restore();
            ctx.globalAlpha = dropA * 0.8;
            ctx.strokeStyle = 'rgba(255,226,180,.7)';
            ctx.lineWidth = Math.max(1, 0.04 * Rd);
            ctx.beginPath();
            ctx.arc(cx, cy, Rd * 0.94, 0.95 * Math.PI, 1.6 * Math.PI);
            ctx.stroke();
            ctx.restore();
        }

        /* El chorro en espiral */
        const spR = (u) => Rd * (1.45 + 3.4 * Math.exp(-u / 1.5)) * S;
        const thick = (1 + 0.55 * seg(t, 1.0, 1.2)) * Math.pow(S, 0.55);
        const spW = (u) => Rd * (0.16 + 0.4 * smooth(clamp((u - 0.8 * Math.PI - 0.4) / (1.6 * Math.PI)))) * thick;
        let head = U_START;
        if (t > 0.52) head = UEND * Math.pow(seg(t, 0.52, 1.18), 1.1);
        else if (t > 0.42) head = lerp(U_START, 0, seg(t, 0.42, 0.52));
        const tail = lerp(U_START, 1.1 * Math.PI + 0.4, smooth(seg(t, 0.95, 1.35)));
        const streamA = 1 - smooth(seg(t, 1.24, 1.5));

        if (head - tail > 0.02 && streamA > 0) {
            const steps = Math.max(10, Math.ceil((head - tail) / 0.03));
            const pts = [];
            for (let i = 0; i <= steps; i++) {
                const u = lerp(tail, head, i / steps);
                const phi = PHI0 - u;
                let taper = tail > U_START + 1e-3 ? smooth(clamp((u - tail) / 0.5)) : 1;
                taper *= 0.75 + 0.25 * smooth(clamp((head - u) / 0.25));
                pts.push({
                    x: cx + Math.cos(phi) * spR(u),
                    y: cy + Math.sin(phi) * spR(u),
                    w: spW(u) * Math.max(0.35, taper)
                });
            }
            ctx.globalAlpha = streamA;
            liquid(pts, false);
            const tip = pts[pts.length - 1];
            blob(tip.x, tip.y, 0.55 * spW(head), PHI0 - head - Math.PI / 2);
            ctx.globalAlpha = 1;
        }

        /* Gotas que suelta la cola del chorro */
        const kTail = seg(t, 0.95, 1.5);
        if (kTail > 0 && kTail < 1) {
            tailDrops.forEach((d) => {
                const angle = PHI0 - d.u + 0.3 * d.j;
                const r = spR(d.u) + Rd * d.v * 2.5 * kTail;
                blob(cx + Math.cos(angle) * r, cy + Math.sin(angle) * r + 1.6 * Rd * kTail * kTail,
                    Rd * d.s * (1 - 0.6 * kTail), angle);
            });
        }

        /* El anillo cerrado */
        const ringA = seg(t, 1.12, 1.16);
        if (ringA > 0) {
            const width = Math.max(0.5 * Rd, ringW);
            const pts = [];
            for (let i = 0; i < 140; i++) {
                const phi = (i / 140) * Math.PI * 2;
                const r = R * (1 + 0.05 * Math.sin(3 * phi + 5 * t) + 0.025 * Math.sin(5 * phi - 3.2 * t));
                pts.push({
                    x: cx + Math.cos(phi) * r,
                    y: cy + Math.sin(phi) * r,
                    w: width * (1 + 0.22 * Math.sin(2 * phi + 1.3 + 2 * t))
                });
            }
            ctx.globalAlpha = ringA;
            liquid(pts, true);
            ctx.globalAlpha = 1;
        }

        /* Gotas que lanza el anillo */
        ringDrops.forEach((d) => {
            const k = clamp((t - 1.2 - 0.5 * d.d) / 0.7);
            if (k <= 0 || k >= 1) return;
            const r = R + ringW / 2 + diag * d.v * k * 0.6;
            blob(cx + Math.cos(d.a) * r, cy + Math.sin(d.a) * r,
                Rd * d.s * (1 - 0.5 * k) * Math.pow(S, 0.3), d.a);
        });

    };

    const frame = (now) => {
        if (start === null) {
            start = now;
            performance.mark('splash-inicio');   // para medir la fluidez con las herramientas del navegador
            canvas.style.background = 'transparent';
        }
        const t = (now - start) / 1000;
        if (t >= END) {
            /* Si el lienzo deja de actualizarse de golpe, algunas gráficas detienen la imagen
               un cuarto de segundo; aquí ocurriría en plena entrada, así que se retrasa */
            if (!finished) finish();
            ctx.clearRect(0, 0, canvas.width, canvas.height);
            if (t < END + LINGER) requestAnimationFrame(frame);
            else { canvas.remove(); onIdle?.(); }
            return;
        }
        paint(t);
        if (!handedOff && t > 1.16) { handedOff = true; onHandoff(); }
        requestAnimationFrame(frame);
    };

    /* Ensayo: la primera vez que la gráfica pinta cada efecto tarda cientos de milisegundos.
       Se pintan por adelantado, tapados con el color del fondo, y el reloj empieza cuando
       los cuadros ya salen a tiempo */
    const rehearsal = [0.1, 0.7, 1.05, 1.2, 1.45, 1.7];
    let last = 0;
    let steady = 0;
    let tries = 0;
    const warm = (now) => {
        steady = now - last < 40 ? steady + 1 : 0;
        last = now;
        if ((!rehearsal.length && steady >= 3) || ++tries > 20) {
            requestAnimationFrame(frame);
            return;
        }
        paint(rehearsal.shift() ?? 0);
        ctx.fillStyle = '#1C130E';
        ctx.fillRect(0, 0, W, H - 0.5);     // no cubre todo: así el navegador no descarta lo dibujado
        requestAnimationFrame(warm);
    };

    requestAnimationFrame(warm);
}

/* Película de la sección 1: fondo verde recortado en WebGL y fotogramas controlados por el scroll */

import { clamp, lerp, seg, smooth, knots, loadImage, reducedMotion, ASSETS } from './utils.js';

const FW = 1920, FH = 1080;
const FPS = 25, FRAMES = 130;
const INTRO_END = 0.84;
const LINEN = [0.949, 0.925, 0.894, 1];
const REEL = [[3.94, INTRO_END], [4.50, 1.10], [5.30, 2.10], [5.60, 2.55], [5.80, 2.95], [6.05, 3.25], [6.94, 5.16]];

const VERT = `
attribute vec2 p;
attribute vec2 t;
varying vec2 v;
void main() { v = t; gl_Position = vec4(p, 0., 1.); }`;

const FRAG = `
precision mediump float;
uniform sampler2D tex;
varying vec2 v;
void main() {
    vec3 c = texture2D(tex, v).rgb;
    float m = max(c.r, c.b);
    float a = 1. - smoothstep(.06, .32, c.g - m);
    c.g = min(c.g, min(m * .96, (c.r + c.b) * .5 + .05));
    gl_FragColor = vec4(c * a, a);
}`;

/* Dibuja un cuadro de la película sin su fondo verde. Devuelve null si no hay WebGL */
function createKeyer(canvas) {
    const gl = canvas.getContext('webgl', { alpha: true, premultipliedAlpha: true, preserveDrawingBuffer: true, antialias: false });
    if (!gl) return null;

    const shader = (type, src) => {
        const s = gl.createShader(type);
        gl.shaderSource(s, src);
        gl.compileShader(s);
        return s;
    };
    const program = gl.createProgram();
    gl.attachShader(program, shader(gl.VERTEX_SHADER, VERT));
    gl.attachShader(program, shader(gl.FRAGMENT_SHADER, FRAG));
    gl.linkProgram(program);
    gl.useProgram(program);

    const buffer = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
    ['p', 't'].forEach((name, i) => {
        const loc = gl.getAttribLocation(program, name);
        gl.enableVertexAttribArray(loc);
        gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 16, i * 8);
    });

    gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
    [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER].forEach((k) => gl.texParameteri(gl.TEXTURE_2D, k, gl.LINEAR));
    [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T].forEach((k) => gl.texParameteri(gl.TEXTURE_2D, k, gl.CLAMP_TO_EDGE));
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);

    let size = '';
    return {
        /* La textura se reserva una vez por tamaño; después cada cuadro solo reemplaza sus píxeles */
        upload(source) {
            const next = `${source.width}x${source.height}`;
            if (next === size) gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, gl.RGBA, gl.UNSIGNED_BYTE, source);
            else gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, source);
            size = next;
        },
        /* rect = rectángulo destino en píxeles del canvas */
        draw(rect, clear) {
            const w = canvas.width, h = canvas.height;
            gl.viewport(0, 0, w, h);
            const x0 = rect.x / w * 2 - 1, x1 = (rect.x + rect.w) / w * 2 - 1;
            const y0 = 1 - rect.y / h * 2, y1 = 1 - (rect.y + rect.h) / h * 2;
            gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([
                x0, y0, 0, 0, x0, y1, 0, 1, x1, y0, 1, 0, x1, y1, 1, 1
            ]), gl.DYNAMIC_DRAW);
            gl.clearColor(...clear);
            gl.clear(gl.COLOR_BUFFER_BIT);
            gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
        }
    };
}

export function createFilm({ canvas, streamCanvas, nav, onRedraw }) {
    const keyer = createKeyer(canvas);
    const streamCtx = streamCanvas.getContext('2d');
    const blobs = new Array(FRAMES);
    const bitmaps = new Map();      // caché LRU de 20 cuadros decodificados
    const decoding = new Set();
    let still = null;
    let served = null;              // imagen de reserva cuando no hay entrada
    let introT = 0;
    let state = { ft: 0, streamA: 1 };
    let vortexShift = 0;
    let painted = '';               // evita volver a subir y dibujar un cuadro idéntico
    let paintedImage = null;
    let lastWanted = 0, direction = 1;

    const ready = loadImage(ASSETS.still).then((img) => { still = img; draw(); }).catch(() => {});

    const nearest = (keys, target) => {
        let best = null;
        for (const k of keys) if (best === null || Math.abs(k - target) < Math.abs(best - target)) best = k;
        return best;
    };

    const cachedIndices = () => blobs.reduce((list, b, i) => (b ? (list.push(i), list) : list), []);

    async function decode(i) {
        if (!blobs[i] || bitmaps.has(i) || decoding.has(i)) return;
        decoding.add(i);
        try {
            /* Sin conversiones de color ni alfa: el cuadro llega a la tarjeta gráfica tal cual */
            const bmp = await createImageBitmap(blobs[i], { premultiplyAlpha: 'none', colorSpaceConversion: 'none' });
            bitmaps.set(i, bmp);
            while (bitmaps.size > 20) {
                const [old, value] = bitmaps.entries().next().value;
                value.close();
                bitmaps.delete(old);
            }
            if (Math.abs(i - Math.round(state.ft * FPS)) <= 1) draw();
        } catch (err) {
            console.warn('No se pudo decodificar el cuadro', i, err);
        } finally {
            decoding.delete(i);
        }
    }

    function source() {
        const wanted = clamp(Math.round(state.ft * FPS), 0, FRAMES - 1);
        const stored = blobs[wanted] ? wanted : nearest(cachedIndices(), wanted);
        if (wanted !== lastWanted) {
            direction = wanted > lastWanted ? 1 : -1;
            lastWanted = wanted;
        }
        /* Mientras no haya cuadros en caché se muestra la imagen inicial */
        /* Con el café ya servido, mientras su cuadro no esté en caché no se enseñan los anteriores: repetirían el vertido */
        const poured = wanted === Math.round(INTRO_END * FPS) && !blobs[wanted];
        if (reducedMotion) return still;
        if (stored === null || poured) return (introT === INTRO_END && state.ft === INTRO_END && served) || still;
        /* Se decodifica por adelantado hacia donde va el scroll, también al subir */
        for (let n = 0; n <= 6; n++) decode(stored + n * direction);
        if (bitmaps.has(stored)) {
            const bmp = bitmaps.get(stored);
            bitmaps.delete(stored);
            bitmaps.set(stored, bmp);
            return bmp;
        }
        const near = nearest(bitmaps.keys(), stored);
        return near === null ? still : bitmaps.get(near);
    }

    /* Encuadre tipo "cover"; en vertical el foco pasa de la taza al vórtice */
    function frameRect() {
        const cw = canvas.width, ch = canvas.height;
        const scale = Math.max(cw / FW, ch / FH);
        const w = FW * scale, h = FH * scale;
        let fx = 0.5, fy = 0.5;
        if (canvas.clientWidth < canvas.clientHeight * 0.9) {
            fx = lerp(0.345, 0.5, smooth(seg(state.ft, 1.1, 2.1)));
            fy = 0.62;
        }
        const x = clamp(cw / 2 - fx * w, cw - w, 0);
        const y = clamp(ch / 2 - fy * h, ch - h, 0);
        vortexShift = (x + w / 2 - cw / 2) / cw;
        return { x, y, w, h };
    }

    function draw() {
        const img = source();
        if (!keyer || !img) return;
        const rect = frameRect();
        const key = [rect.x, rect.y, rect.w, rect.h, state.streamA, canvas.width, canvas.height].join();
        if (img === paintedImage && key === painted) return;
        paintedImage = img;
        painted = key;
        keyer.upload(img);

        /* Pasada 1: transparente, para copiar el chorro por delante de la navegación */
        keyer.draw(rect, [0, 0, 0, 0]);
        streamCtx.clearRect(0, 0, streamCanvas.width, streamCanvas.height);
        if (state.streamA > 0) {
            const h = Math.min(streamCanvas.height, canvas.height);
            streamCtx.globalAlpha = state.streamA;
            streamCtx.drawImage(canvas, 0, 0, canvas.width, h, 0, 0, canvas.width, h);
        }
        /* Pasada 2: sobre lino, que es lo que ve la página */
        keyer.draw(rect, LINEN);
    }

    function resize() {
        const dpr = Math.min(window.devicePixelRatio || 1, 2);
        canvas.width = Math.round(canvas.clientWidth * dpr);
        canvas.height = Math.round(canvas.clientHeight * dpr);
        const sh = nav.offsetHeight + 6;
        streamCanvas.style.width = `${canvas.clientWidth}px`;
        streamCanvas.style.height = `${sh}px`;
        streamCanvas.width = canvas.width;
        streamCanvas.height = Math.round(sh * dpr);
        painted = '';
        draw();
    }

    /* Recorre la película una vez y guarda cada cuadro como JPEG */
    function cacheFrames() {
        if (reducedMotion) return;
        const video = document.createElement('video');
        video.crossOrigin = 'anonymous';
        video.muted = true;
        video.playsInline = true;
        video.preload = 'auto';
        video.setAttribute('aria-hidden', 'true');
        video.style.cssText = 'position:fixed;left:0;bottom:0;width:2px;height:2px;opacity:.01;pointer-events:none';
        const buffer = document.createElement('canvas');
        const bctx = buffer.getContext('2d');

        const claimed = new Set();
        const store = (i, blob) => { if (blob) { blobs[i] = blob; onRedraw(); } };
        let worker = null;
        if ('VideoFrame' in window && 'OffscreenCanvas' in window) {
            worker = new Worker(new URL('./encoder.js', import.meta.url));
            let received = 0;
            worker.onmessage = ({ data }) => {
                store(data.i, data.blob);
                if (++received === FRAMES) worker.terminate();
            };
            worker.onerror = () => { worker = null; };
        }
        /* El número de cuadro sale de la imagen que de verdad se dibuja: con el hilo principal ocupado,
           el aviso llega tarde y el video ya muestra un cuadro posterior al anunciado */
        const grab = (announced) => {
            if (!video.videoWidth) return;
            let image = video;
            let time = video.currentTime;
            if ('VideoFrame' in window) {
                try {
                    image = new VideoFrame(video);
                    time = image.timestamp / 1e6;
                } catch (err) {
                    return;
                }
            } else if (Math.abs(time - announced) > 1 / FPS) {
                return;                 // sin VideoFrame se descarta; se recupera después buscando
            }
            const i = clamp(Math.floor(time * FPS + 0.01), 0, FRAMES - 1);
            if (!claimed.has(i)) {
                claimed.add(i);
                const w = Math.min(1600, video.videoWidth);
                if (worker && image !== video) {
                    worker.postMessage({ i, frame: image, width: w }, [image]);
                    return;                 // el cuadro ahora pertenece al worker
                }
                buffer.width = w;
                buffer.height = Math.round(w * video.videoHeight / video.videoWidth);
                bctx.drawImage(image, 0, 0, buffer.width, buffer.height);
                buffer.toBlob((blob) => store(i, blob), 'image/jpeg', 0.9);
            }
            if (image !== video) image.close();
        };

        const seek = (time) => new Promise((resolve) => {
            const done = () => { clearTimeout(timer); video.removeEventListener('seeked', done); resolve(); };
            const timer = setTimeout(done, 1500);
            video.addEventListener('seeked', done);
            video.currentTime = time;
        });

        let filling = false;
        const fillGaps = async () => {
            if (filling) return;
            filling = true;
            video.pause();
            if (video.readyState < 2) {
                await new Promise((resolve) => {
                    video.addEventListener('loadeddata', resolve, { once: true });
                    setTimeout(resolve, 8000);
                });
            }
            for (let i = 0; i < FRAMES; i++) {
                if (claimed.has(i)) continue;
                await seek((i + 0.5) / FPS);
                grab((i + 0.5) / FPS);
            }
            video.removeAttribute('src');
            video.load();
            video.remove();
        };

        if ('requestVideoFrameCallback' in video) {
            const onFrame = (_, meta) => {
                if (filling) return;
                grab(meta.mediaTime);
                video.requestVideoFrameCallback(onFrame);
            };
            video.requestVideoFrameCallback(onFrame);
            video.addEventListener('ended', fillGaps, { once: true });
        } else {
            video.addEventListener('loadeddata', fillGaps, { once: true });
        }
        video.src = ASSETS.film;
        document.body.appendChild(video);
        /* Se pide reproducir de inmediato: iOS puede no descargar nada hasta entonces */
        if ('requestVideoFrameCallback' in video) video.play().catch(fillGaps);
    }

    /* Intro: el chorro cae en la taza (segundos 0 → 0.84 en tiempo real) */
    function startIntro() {
        if (reducedMotion) return;
        const asked = performance.now();
        let started = null;
        const step = (now) => {
            if (started === null) {
                if (!blobs[Math.round(INTRO_END * FPS)] && now - asked < 4000) {
                    requestAnimationFrame(step);
                    return;
                }
                started = now;
            }
            introT = Math.min(INTRO_END, (now - started) / 1000);
            onRedraw();
            if (introT < INTRO_END) requestAnimationFrame(step);
        };
        requestAnimationFrame(step);
    }

    /* Sin entrada: el café aparece ya servido */
    function skipIntro() {
        if (reducedMotion) return;
        introT = INTRO_END;
        loadImage(ASSETS.poured).then((img) => { served = img; draw(); }).catch(() => {});
        onRedraw();
    }

    /* Aplica el tiempo del carrete (t) y el avance de la inmersión (tr) */
    function render(t, q, tr) {
        const ft = t <= 3.94 ? introT : knots([[3.94, introT], ...REEL.slice(1)], t);
        state = {
            ft: reducedMotion ? 0 : ft,
            streamA: q > 0 ? 0 : 1 - smooth(seg(ft, 1.6, 1.85))
        };
        const dive = smooth(seg(tr, 6.94, 8.3));
        canvas.style.transform = dive ? `scale(${1 + 0.22 * dive})` : '';
        canvas.style.filter = dive ? `brightness(${1 - 0.38 * dive}) saturate(${1 + 0.25 * dive})` : '';
        draw();
        return vortexShift;
    }

    /* Con la película fuera de pantalla no debe quedar el chorro sobre la navegación */
    function clearStream() {
        state.streamA = 0;
        painted = '';
        streamCtx.clearRect(0, 0, streamCanvas.width, streamCanvas.height);
    }

    return { render, resize, startIntro, skipIntro, cacheFrames, clearStream, ready };
}

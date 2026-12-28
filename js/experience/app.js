/* Orquesta el inicio: splash, película con scroll, etiquetas 3D, revelado del carrusel y navegación */

import { clamp, seg, smooth, reducedMotion, smallScreen, lockScroll } from './utils.js';
import { playSplash } from './splash.js';
import { createFilm } from './film.js';

const $ = (sel) => document.querySelector(sel);

const html = document.documentElement;
const nav = $('.site-nav');
const film = $('.film');
const stage = $('.film-stage');
const ringwrap = $('.ringwrap');
const headline = $('.headline');
const outline = $('.outline-word');
const splash = $('#splash');

let tags = null;
let ring = null;
let ringNav = 0;
let frame = 0;
let eased = null;           // posición suavizada de la película
let lastTime = 0;

/* La animación persigue al scroll en vez de saltar con cada muesca de la rueda.
   En saltos largos (enlaces de la navegación) se coloca de inmediato */
function ease(target, vh) {
    const now = performance.now();
    const dt = Math.min(now - lastTime, 34);
    lastTime = now;
    if (reducedMotion || eased === null || Math.abs(target - eased) > 1.5 * vh) return (eased = target);
    eased += (target - eased) * (1 - Math.exp(-dt / 90));
    if (Math.abs(target - eased) < 0.5) eased = target;
    else schedule();
    return eased;
}

const movie = createFilm({
    canvas: $('.film-canvas'),
    streamCanvas: $('#streamCanvas'),
    nav,
    onRedraw: schedule
});

function setNav(opacity, compact) {
    nav.classList.toggle('is-compact', compact);
    nav.style.opacity = opacity;
    const usable = opacity > 0.5;
    nav.inert = !usable;
    nav.style.visibility = opacity > 0.01 ? 'visible' : 'hidden';
}

/* Sin movimiento no hay recorrido con scroll: la taza ocupa una pantalla y el carrusel,
   ya aterrizado, la siguiente. Ver el bloque equivalente en experience.css */
function updateStill() {
    const vh = stage.offsetHeight;
    movie.render(3.94, 1, 3.94);
    ring?.setProgress(1, 9);
    const rect = ringwrap.getBoundingClientRect();
    html.classList.toggle('ring-active', rect.top < vh / 2 && rect.bottom > vh / 2);
    setNav(1, window.scrollY > 40);
}

function update() {
    frame = 0;
    if (reducedMotion) return updateStill();
    const rect = film.getBoundingClientRect();
    const vh = stage.offsetHeight;
    const sc = ease(-rect.top, vh);
    const p = clamp(sc / (3 * vh));
    const t = 3.94 + 3.0 * p;
    const q = clamp((sc - 3 * vh) / vh);
    const tr = q < 0.3 ? 6.94 + 1.36 * q / 0.3 : 8.30 + 0.70 * (q - 0.3) / 0.7;
    /* Después de la película la navegación vuelve compacta sobre reservas, ubicación y contacto */
    const inContent = rect.bottom < vh - 40;

    if (rect.bottom > 0) {
        const shift = movie.render(t, q, q > 0 ? tr : t);
        tags?.render(q > 0 ? tr : t, shift);
    } else {
        movie.clearStream();
    }
    ring?.setProgress(q, tr);

    headline.style.opacity = 1 - smooth(seg(t, 4.55, 4.90));
    outline.style.opacity = smooth(seg(t, 4.57, 4.90)) * (1 - smooth(seg(t, 5.80, 6.00)));
    outline.style.transform = `scale(${1 + 0.07 * seg(t, 4.57, 5.38)})`;

    html.classList.toggle('ring-active', q > 0 && !inContent);
    if (inContent) setNav(1, true);
    else if (ring && q > 0 && tr >= 8.30) setNav(ringNav, false);
    else setNav(1 - smooth(seg(t, 5.85, 6.15)), false);
}

function schedule() {
    if (!frame) frame = requestAnimationFrame(update);
}

/* Entrada única: navegación y titular suben mientras el chorro cae en la taza */
function enter() {
    html.classList.add('in');
    if (!reducedMotion) {
        const options = (delay) => ({ duration: 1000, delay, easing: 'cubic-bezier(.16,1,.3,1)', fill: 'backwards' });
        [...nav.children].forEach((child, i) => {
            child.animate([{ opacity: 0, translate: '0 -10px' }, { opacity: 1, translate: '0 0' }], options(i * 80));
        });
        headline.querySelectorAll('[data-rise]').forEach((line, i) => {
            line.animate([{ opacity: 0, translate: '0 18px' }, { opacity: 1, translate: '0 0' }], options(220 + i * 120));
        });
    }
    movie.startIntro();
}

/* Las escenas 3D dependen de Three.js: si falla la descarga, el resto del sitio sigue funcionando */
async function loadScenes() {
    try {
        const { createTags } = await import('./tags.js');
        tags = await createTags($('.tags-canvas'));
        schedule();
    } catch (err) {
        console.warn('No se pudieron crear las etiquetas 3D', err);
    }
    try {
        const { createRing } = await import('./ring.js');
        ring = await createRing({
            section: $('.ring'),
            onNav: (value) => {
                if (value === ringNav) return;
                ringNav = value;
                schedule();
            }
        });
        schedule();
    } catch (err) {
        console.warn('No se pudo crear el carrusel 3D', err);
        $('.ringwrap').hidden = true;
    }
}

function resize() {
    movie.resize();
    tags?.resize();
    ring?.resize();
    schedule();
}

movie.resize();

/* Sin splash si se pide menos movimiento o si se llega a una sección (#reservas, #contacto…) */
const deepLink = location.hash && location.hash !== '#inicio';

/* La película pesa varios MB: no se baja con ahorro de datos y, al entrar directo
   a una sección, solo cuando la persona sube hasta ella */
let cached = false;
function cacheFilm() {
    if (cached || navigator.connection?.saveData || film.getBoundingClientRect().bottom <= 0) return;
    cached = true;
    window.removeEventListener('scroll', cacheFilmOnWayUp);
    movie.cacheFrames();
}
/* El salto inicial hasta la sección baja pasando sobre la película: solo cuenta si se sube */
let lastY = 0;
function cacheFilmOnWayUp() {
    const up = window.scrollY < lastY;
    lastY = window.scrollY;
    if (up) cacheFilm();
}
if (deepLink) window.addEventListener('scroll', cacheFilmOnWayUp, { passive: true });
else cacheFilm();
if (reducedMotion || window.scrollY > 20 || deepLink) {
    splash?.remove();
    enter();
}

window.addEventListener('scroll', schedule, { passive: true });
window.addEventListener('resize', resize);
smallScreen.addEventListener('change', resize);
update();

/* Resuelve cuando la página vuelve a pintar con fluidez: la gráfica sigue trabajando un rato
   después de que termina el código que crea las escenas 3D */
function settled(frames = 4) {
    return new Promise((resolve) => {
        let last = performance.now();
        let smoothFrames = 0;
        const check = (now) => {
            smoothFrames = now - last < 40 ? smoothFrames + 1 : 0;
            last = now;
            if (smoothFrames >= frames) resolve();
            else requestAnimationFrame(check);
        };
        requestAnimationFrame(check);
    });
}

/* Crear las escenas 3D congela la página durante cientos de milisegundos: se hace con la pantalla
   todavía quieta y la animación de entrada empieza cuando ya todo está listo (o, como máximo, al segundo y medio) */
const scenes = loadScenes();
if (splash?.isConnected) {
    splash.dataset.running = 'true';
    lockScroll(true);
    const limit = new Promise((resolve) => setTimeout(resolve, 1500));
    Promise.race([Promise.all([scenes, movie.ready]).then(() => settled()), limit])
        .then(() => playSplash(splash, enter));
}

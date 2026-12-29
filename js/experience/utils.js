/* Utilidades compartidas por las animaciones */

export const clamp = (v, min = 0, max = 1) => Math.min(max, Math.max(min, v));
export const lerp = (a, b, k) => a + (b - a) * k;
/* Avance 0..1 de t dentro del tramo [a, b] */
export const seg = (t, a, b) => clamp((t - a) / (b - a));
export const smooth = (k) => k * k * (3 - 2 * k);
export const eio = (k) => (k < 0.5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2);
export const eout = (k) => 1 - Math.pow(1 - k, 3);

/* Interpolación lineal entre nudos [[x, y], ...] ordenados por x */
export const knots = (list, x) => {
    if (x <= list[0][0]) return list[0][1];
    for (let i = 1; i < list.length; i++) {
        const [x1, y1] = list[i];
        if (x <= x1) {
            const [x0, y0] = list[i - 1];
            return lerp(y0, y1, (x - x0) / (x1 - x0));
        }
    }
    return list[list.length - 1][1];
};

export const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
export const smallScreen = window.matchMedia('(max-width: 819px), (orientation: portrait) and (max-width: 1024px)');

const asset = (path) => new URL(`../../public/assets/${path}`, import.meta.url).href;

export const ASSETS = {
    film: asset('videos/espresso-film.mp4'),
    still: asset('images/experience/film-still.webp'),
    poured: asset('images/experience/film-poured.webp'),   // el café ya servido (cuadro 0.84 s de la película)
    pour: asset('images/experience/pour.webp'),
    bag: asset('models/bag.glb'),
    cup: asset('models/cup.glb')
};

export const loadImage = (src) => new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = reject;
    img.src = src;
});

/* Impide desplazarse sin ocultar la barra lateral: ocultarla cambia el ancho de la ventana
   y obliga a rehacer los gráficos justo al terminar la entrada */
const SCROLL_KEYS = new Set([' ', 'PageUp', 'PageDown', 'Home', 'End', 'ArrowUp', 'ArrowDown']);
const block = (e) => {
    if (e.type !== 'keydown' || (SCROLL_KEYS.has(e.key) && !e.target.closest?.('a, button, input, textarea, select'))) e.preventDefault();
};
const SCROLL_EVENTS = ['wheel', 'touchmove', 'keydown'];
export function lockScroll(locked) {
    SCROLL_EVENTS.forEach((type) => {
        if (locked) window.addEventListener(type, block, { passive: false });
        else window.removeEventListener(type, block);
    });
}

/* Deja pintar un cuadro entre dos tareas pesadas, para que el scroll no se congele */
export const breathe = () => new Promise((resolve) => setTimeout(resolve, 32));

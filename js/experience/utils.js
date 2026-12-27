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

const CDN = 'https://d8j0ntlcm91z4.cloudfront.net/user_38xzZboKViGWJOttwIXH07lWA1P/';

export const ASSETS = {
    film: CDN + 'hf_20261219_061652_a83848ad-f985-4d9f-a404-dc7ef760ee03.mp4',
    still: CDN + 'hf_20261219_061538_39776c38-ded0-41e8-b47f-e588d8ae75c7.png',
    pour: CDN + 'hf_20261218_120031_f4dd9b2e-b4fd-4cba-a27c-e4a0f8d06a8d.png',
    bag: new URL('../../public/assets/models/bag.glb', import.meta.url).href,
    cup: new URL('../../public/assets/models/cup.glb', import.meta.url).href
};

/* Redimensiona y convierte a WebP las imágenes grandes antes de descargarlas */
export const optimized = (url, width) =>
    `https://images.higgs.ai/?default=1&output=webp&url=${encodeURIComponent(url)}&w=${width}&q=85`;

export const loadImage = (src) => new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = reject;
    img.src = src;
});

/* Convierte cada cuadro de la película en JPEG fuera del hilo principal, para no frenar el scroll */

let canvas = null;

self.onmessage = async ({ data: { i, frame, width } }) => {
    const height = Math.round(width * frame.displayHeight / frame.displayWidth);
    canvas ??= new OffscreenCanvas(width, height);
    canvas.getContext('2d').drawImage(frame, 0, 0, width, height);
    frame.close();
    const blob = await canvas.convertToBlob({ type: 'image/jpeg', quality: 0.9 });
    self.postMessage({ i, blob });
};

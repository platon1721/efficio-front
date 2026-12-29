/** Longest side kept while a picture is being cut: enough to zoom in without filling a phone's memory. */
const maxSource = 2400;
/** Side of the finished square picture. */
const finished = 1000;

export const maxZoom = 6;

/** How the picture lies in its square frame. */
export interface PictureView {
    /** 1 shows all of it; more zooms in. */
    zoom: number;
    /** How far its middle is from the middle of the frame, as a part of the frame's side. */
    x: number;
    y: number;
}

export const wholePicture: PictureView = { zoom: 1, x: 0, y: 0 };

function canvasOf(width: number, height: number) {
    const canvas = document.createElement('canvas');
    canvas.width = Math.max(1, Math.round(width));
    canvas.height = Math.max(1, Math.round(height));
    const context = canvas.getContext('2d');
    if (!context) throw new Error('The picture could not be read');
    context.imageSmoothingQuality = 'high';
    return { canvas, context };
}

/** Opens a picture, the way up it was taken. Throws if the browser can't read it. */
export async function openPicture(file: Blob): Promise<HTMLCanvasElement> {
    const bitmap = await createImageBitmap(file, { imageOrientation: 'from-image' });
    const scale = Math.min(1, maxSource / Math.max(bitmap.width, bitmap.height));
    const { canvas, context } = canvasOf(bitmap.width * scale, bitmap.height * scale);
    context.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    bitmap.close();
    return canvas;
}

/** A quarter turn to the right. */
export function turnPicture(source: HTMLCanvasElement): HTMLCanvasElement {
    const { canvas, context } = canvasOf(source.height, source.width);
    context.translate(canvas.width, 0);
    context.rotate(Math.PI / 2);
    context.drawImage(source, 0, 0);
    return canvas;
}

/** Sides of the picture as parts of the frame's side. */
function sizeIn(source: HTMLCanvasElement, zoom: number) {
    const longest = Math.max(source.width, source.height);
    return { width: (source.width / longest) * zoom, height: (source.height / longest) * zoom };
}

/** The zoom at which nothing of the frame is left empty. */
export const fillZoom = (source: HTMLCanvasElement) =>
    Math.min(maxZoom, Math.max(source.width, source.height) / Math.min(source.width, source.height));

/** Keeps the frame full where the picture is larger than it, and the picture whole where it is smaller. */
export function keepInFrame(source: HTMLCanvasElement, view: PictureView): PictureView {
    const zoom = Math.min(maxZoom, Math.max(1, view.zoom));
    const { width, height } = sizeIn(source, zoom);
    const within = (value: number, side: number) => {
        const room = Math.abs(side - 1) / 2;
        return Math.min(room, Math.max(-room, value));
    };
    return { zoom, x: within(view.x, width), y: within(view.y, height) };
}

/** Draws what the frame shows. Where the picture doesn't reach stays see-through. */
export function drawPicture(target: HTMLCanvasElement, source: HTMLCanvasElement, view: PictureView) {
    const context = target.getContext('2d');
    if (!context) return;
    const side = target.width;
    const { width, height } = sizeIn(source, view.zoom);
    context.imageSmoothingQuality = 'high';
    context.clearRect(0, 0, side, side);
    context.drawImage(source, (0.5 + view.x - width / 2) * side, (0.5 + view.y - height / 2) * side, width * side, height * side);
}

const toBlob = (canvas: HTMLCanvasElement, type: string, quality?: number) => new Promise<Blob>((resolve, reject) =>
    canvas.toBlob((blob) => (blob ? resolve(blob) : reject(new Error('The picture could not be saved'))), type, quality));

function isSeeThrough(canvas: HTMLCanvasElement) {
    const { data } = canvas.getContext('2d')!.getImageData(0, 0, canvas.width, canvas.height);
    for (let i = 3; i < data.length; i += 4) if (data[i] < 255) return true;
    return false;
}

/** The finished picture: a square with what the frame shows, as small a file as keeps it so. */
export async function cutPicture(source: HTMLCanvasElement, view: PictureView): Promise<Blob> {
    // A small picture isn't blown up.
    const side = Math.min(finished, Math.max(200, Math.max(source.width, source.height) / view.zoom));
    const { canvas } = canvasOf(side, side);
    drawPicture(canvas, source, view);
    if (!isSeeThrough(canvas)) return toBlob(canvas, 'image/jpeg', 0.88);
    // JPEG has no transparency. A browser that can't write WebP (Safari) gives a PNG instead.
    return toBlob(canvas, 'image/webp', 0.88);
}

/**
 * The view after keeping only a smaller square of the frame.
 * Its side and middle are parts of the frame's side, the middle from the frame's middle.
 */
export const cropTo = (view: PictureView, square: { side: number; x: number; y: number }): PictureView => ({
    zoom: view.zoom / square.side,
    x: (view.x - square.x) / square.side,
    y: (view.y - square.y) / square.side,
});

/** The picture among what was pasted or dropped, if there is one. */
export const pictureIn = (data: DataTransfer | null) =>
    [...(data?.files ?? [])].find((file) => file.type.startsWith('image/'));

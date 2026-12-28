const MAX_SIDE = 1000;

/**
 * A phone photo is several megabytes; a product picture needs a fraction of that.
 * Returns a JPEG no larger than 1000 px. Fails for what the browser can't open.
 */
export async function shrinkImage(file: File): Promise<Blob> {
    const image = await createImageBitmap(file);
    const scale = Math.min(1, MAX_SIDE / Math.max(image.width, image.height));
    const canvas = document.createElement('canvas');
    canvas.width = Math.max(1, Math.round(image.width * scale));
    canvas.height = Math.max(1, Math.round(image.height * scale));

    const context = canvas.getContext('2d')!;
    context.fillStyle = '#ffffff'; // JPEG has no transparency
    context.fillRect(0, 0, canvas.width, canvas.height);
    context.drawImage(image, 0, 0, canvas.width, canvas.height);
    image.close();

    return new Promise((resolve, reject) =>
        canvas.toBlob((blob) => (blob ? resolve(blob) : reject(new Error('The picture could not be read'))), 'image/jpeg', 0.85));
}

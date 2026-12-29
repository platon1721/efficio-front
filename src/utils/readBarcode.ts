import wasmUrl from 'zxing-wasm/reader/zxing_reader.wasm?url';
import { BarcodeDetector, prepareZXingModule } from 'barcode-detector/ponyfill';

// Served with the application: the library would take it from another site.
prepareZXingModule({ overrides: { locateFile: (path: string, prefix: string) => (path.endsWith('.wasm') ? wasmUrl : prefix + path) } });

const detector = new BarcodeDetector({ formats: ['ean_13', 'ean_8', 'upc_a', 'upc_e', 'code_128', 'code_39', 'itf'] });

/** The number of the barcode in the picture, or null. */
export async function readBarcode(picture: HTMLVideoElement | ImageBitmap): Promise<string | null> {
    return (await detector.detect(picture))[0]?.rawValue ?? null;
}

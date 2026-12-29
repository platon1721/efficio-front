import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Camera, X } from 'lucide-react';
import { canUseCamera, useCamera } from '../../utils/useCamera';
import { Overlay } from '../ui';

// The reader is large, so it is loaded only when someone scans.
const loadReader = () => import('../../utils/readBarcode');

/** Finds a product by its barcode: with the camera, or from a photo where the browser doesn't give a page the camera. */
export function ScanDialog({ onCode, onClose }: {
    /** Returns false when nothing here has the code; scanning goes on. */
    onCode: (code: string) => boolean;
    onClose: () => void;
}) {
    const { video, state, onReady } = useCamera();
    const [message, setMessage] = useState('');
    const photo = useRef<HTMLInputElement>(null);

    const latest = useRef<(code: string | null) => boolean>(() => false);
    latest.current = (code) => {
        if (!code) return false;
        if (onCode(code)) return true;
        setMessage(`No product here has the barcode ${code}.`);
        return false;
    };

    useEffect(() => {
        if (state !== 'ready') return;
        let left = false;
        const look = async () => {
            try {
                const { readBarcode } = await loadReader();
                while (!left) {
                    const code = video.current && await readBarcode(video.current);
                    if (left || latest.current(code)) return;
                    await new Promise((resolve) => setTimeout(resolve, 150));
                }
            } catch {
                if (!left) setMessage("The scanner couldn't be started. Type the number into the search instead.");
            }
        };
        void look();
        return () => { left = true; };
    }, [state, video]);

    const readPhoto = async (file: File | undefined) => {
        if (!file) return;
        setMessage('Reading…');
        try {
            const { readBarcode } = await loadReader();
            const bitmap = await createImageBitmap(file, { imageOrientation: 'from-image' });
            const code = await readBarcode(bitmap);
            bitmap.close();
            if (!code) setMessage('No barcode found in the photo. Take it closer and straight.');
            else latest.current(code);
        } catch {
            setMessage("The photo couldn't be read. Try again.");
        }
    };

    // It can be opened from a form in a window, so it is outside of it and on top.
    return createPortal(
        <Overlay onDismiss={onClose} layer="z-[60]">
            <div role="dialog" aria-label="Scan barcode" className="flex max-h-[95vh] w-full max-w-md flex-col rounded-2xl bg-white shadow-xl">
                <div className="flex items-center justify-between border-b border-gray-100 px-5 py-4">
                    <h2 className="font-semibold text-gray-900">Scan barcode</h2>
                    <button type="button" autoFocus aria-label="Close" onClick={onClose} className="rounded p-1 text-gray-400 hover:bg-gray-100"><X className="h-5 w-5" /></button>
                </div>
                <div className="min-h-0 flex-1 space-y-4 overflow-y-auto p-5 text-center text-sm text-gray-600">
                    {state === 'failed' ? (
                        <>
                            <p>{canUseCamera()
                                ? 'The camera can\'t be used. Allow it in the browser, or take a photo of the barcode.'
                                : 'The browser gives a page the camera only over HTTPS. A photo of the barcode works here too.'}</p>
                            <button type="button" onClick={() => photo.current?.click()} className="inline-flex items-center gap-2 rounded-xl bg-brand-gradient px-5 py-3 font-semibold text-white hover:brightness-110">
                                <Camera className="h-4 w-4" /> Take a photo
                            </button>
                            <input ref={photo} type="file" accept="image/*" capture="environment" aria-label="Photo of a barcode" tabIndex={-1} className="hidden" onChange={(e) => { void readPhoto(e.target.files?.[0]); e.target.value = ''; }} />
                        </>
                    ) : (
                        <div className="relative overflow-hidden rounded-xl bg-gray-900">
                            <video ref={video} autoPlay playsInline muted onLoadedData={onReady} className="aspect-[4/3] w-full object-cover" />
                            <div aria-hidden className="absolute inset-x-8 top-1/2 h-24 -translate-y-1/2 rounded-lg border-2 border-white/80" />
                        </div>
                    )}
                    <p role="status">{message || (state === 'failed' ? '' : 'Hold the barcode in the frame.')}</p>
                </div>
            </div>
        </Overlay>,
        document.body,
    );
}

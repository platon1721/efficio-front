import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Camera, ClipboardPaste, ImagePlus } from 'lucide-react';
import { toast } from 'sonner';
import { pictureIn } from '../../utils/picture';
import { Overlay } from '../ui';
import { PictureCropper, type OpenPicture } from './PictureCropper';
import { cancelButton, PictureWindow, primaryButton } from './PictureWindow';
import { readPicture } from './readPicture';

/** The browser lets a page read the clipboard and the camera only over HTTPS or on localhost. */
const canReadClipboard = () => typeof navigator.clipboard?.read === 'function';
const canUseCamera = () => typeof navigator.mediaDevices?.getUserMedia === 'function';
/** A phone has a camera app of its own, which works without HTTPS too. */
const isPhone = () => window.matchMedia('(pointer: coarse)').matches;

/** Add a picture and cut it to fit, in two steps. */
export function PictureDialog({ picture, onDone, onClose }: {
    /** One to adjust; without it, first a picture is chosen. */
    picture: OpenPicture | null;
    onDone: (result: Blob, picture: OpenPicture) => void;
    onClose: () => void;
}) {
    // The number makes a picture that takes another's place start afresh.
    const [step, setStep] = useState<{ picture: OpenPicture | null; camera?: boolean; key: number }>({ picture, key: 0 });
    const [over, setOver] = useState(false);
    const files = useRef<HTMLInputElement>(null);
    const photo = useRef<HTMLInputElement>(null);

    const open = async (file: Blob | undefined) => {
        const next = file && await readPicture(file);
        if (next) setStep((now) => ({ picture: next, key: now.key + 1 }));
    };
    const back = () => setStep((now) => ({ picture: null, key: now.key + 1 }));

    const onPaste = useRef<(e: ClipboardEvent) => void>(() => {});
    onPaste.current = (e) => {
        const file = pictureIn(e.clipboardData);
        if (!file) return;
        e.preventDefault();
        void open(file);
    };
    useEffect(() => {
        const listen = (e: ClipboardEvent) => onPaste.current(e);
        document.addEventListener('paste', listen);
        return () => document.removeEventListener('paste', listen);
    }, []);

    const pasteByButton = async () => {
        try {
            for (const item of await navigator.clipboard.read()) {
                const type = item.types.find((t) => t.startsWith('image/'));
                if (type) return void open(await item.getType(type));
            }
            toast.error('There is no picture to paste. Copy one first.');
        } catch {
            toast.error("The browser didn't allow it. Press Ctrl+V, or ⌘V on a Mac.");
        }
    };

    const tool = 'inline-flex flex-1 items-center justify-center gap-2 rounded-lg border border-gray-300 px-3 py-2.5 text-sm font-medium text-gray-700 hover:bg-gray-50';

    // Outside the product's form, so that Enter here doesn't save the product.
    return createPortal(
        <Overlay onDismiss={onClose} layer="z-[60]">
            {step.picture ? (
                <PictureCropper key={step.key} picture={step.picture} onDone={onDone} onBack={back} onClose={onClose} />
            ) : step.camera ? (
                <TakePhoto onTaken={(file) => void open(file)} onBack={back} onClose={onClose} />
            ) : (
                <PictureWindow title="Add product picture" onClose={onClose} footer={<button type="button" onClick={onClose} className={cancelButton}>Cancel</button>}>
                    <div
                        onDragOver={(e) => { e.preventDefault(); setOver(true); }}
                        onDragLeave={() => setOver(false)}
                        onDrop={(e) => {
                            e.preventDefault();
                            setOver(false);
                            const file = pictureIn(e.dataTransfer);
                            if (file) void open(file);
                            else toast.error('Drop a picture file here, or copy the picture and paste it.');
                        }}
                        className={`flex flex-col items-center rounded-2xl border-2 border-dashed px-4 py-10 text-center ${over ? 'border-brand-500 bg-brand-50' : 'border-gray-300'}`}
                    >
                        <ImagePlus className="h-14 w-14 text-gray-500" strokeWidth={1.25} />
                        <p className="mt-4 text-lg font-semibold text-gray-900">Drop your image here</p>
                        <p className="mb-4 mt-1 text-sm text-gray-500">or choose a file</p>
                        <button type="button" autoFocus onClick={() => files.current?.click()} className={`${primaryButton} px-6! py-2.5!`}>Choose file</button>
                        <p className="mt-4 text-xs text-gray-500">JPG, PNG or WebP</p>
                    </div>
                    <div className="flex flex-wrap gap-3">
                        {canReadClipboard() && <button type="button" onClick={() => void pasteByButton()} className={tool}><ClipboardPaste className="h-4 w-4" /> Paste image</button>}
                        {(isPhone() || canUseCamera()) && (
                            <button type="button" onClick={() => (isPhone() ? photo.current?.click() : setStep((now) => ({ ...now, camera: true })))} className={tool}>
                                <Camera className="h-4 w-4" /> Take photo
                            </button>
                        )}
                    </div>
                    <input ref={files} type="file" accept="image/jpeg,image/png,image/webp" aria-label="Product picture" tabIndex={-1} className="hidden" onChange={(e) => { void open(e.target.files?.[0]); e.target.value = ''; }} />
                    <input ref={photo} type="file" accept="image/*" capture="environment" aria-label="Photo" tabIndex={-1} className="hidden" onChange={(e) => { void open(e.target.files?.[0]); e.target.value = ''; }} />
                </PictureWindow>
            )}
        </Overlay>,
        document.body,
    );
}

/** The computer's camera. */
function TakePhoto({ onTaken, onBack, onClose }: { onTaken: (photo: Blob) => void; onBack: () => void; onClose: () => void }) {
    const video = useRef<HTMLVideoElement>(null);
    const [state, setState] = useState<'starting' | 'ready' | 'failed'>('starting');

    useEffect(() => {
        let stream: MediaStream | undefined;
        let left = false;
        const stop = () => stream?.getTracks().forEach((track) => track.stop());
        navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment', width: { ideal: 1920 }, height: { ideal: 1080 } } })
            .then((given) => {
                stream = given;
                if (left) stop(); // closed before the permission came
                else if (video.current) video.current.srcObject = given;
            })
            .catch(() => { if (!left) setState('failed'); });
        return () => { left = true; stop(); };
    }, []);

    const take = () => {
        const from = video.current;
        if (!from) return;
        const canvas = document.createElement('canvas');
        canvas.width = from.videoWidth;
        canvas.height = from.videoHeight;
        canvas.getContext('2d')?.drawImage(from, 0, 0);
        canvas.toBlob((blob) => { if (blob) onTaken(blob); }, 'image/jpeg', 0.95);
    };

    return (
        <PictureWindow
            title="Take photo"
            onClose={onClose}
            footer={
                <>
                    <button type="button" onClick={onBack} className={`${cancelButton} mr-auto`}>Back</button>
                    <button type="button" onClick={onClose} className={cancelButton}>Cancel</button>
                    <button type="button" disabled={state !== 'ready'} onClick={take} className={primaryButton}>Take photo</button>
                </>
            }
        >
            {state === 'failed'
                ? <p role="alert" className="py-10 text-center text-sm text-gray-600">The camera can't be used. Allow it in the browser, or choose a file instead.</p>
                : <video ref={video} autoPlay playsInline muted onLoadedData={() => setState('ready')} className="aspect-video w-full rounded-xl bg-gray-900 object-contain" />}
        </PictureWindow>
    );
}

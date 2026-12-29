import { useEffect, useRef, useState } from 'react';
import { ImagePlus, Package } from 'lucide-react';
import type { Product } from '../../types/api';
import { pictureIn } from '../../utils/picture';
import type { OpenPicture } from './PictureCropper';
import { PictureDialog } from './PictureDialog';
import { readPicture } from './readPicture';
import { useObjectUrl, useProductImage } from './useProductImage';

/** The product's picture in its form. A click adds one, or adjusts the one there is; one can be dropped or pasted too. */
export function PictureField({ tenantId, product, picture, onChange, readOnly }: {
    tenantId: string;
    product?: Product;
    /** A new one, null to remove the current one, undefined to leave it. */
    picture: Blob | null | undefined;
    onChange: (picture: Blob | null | undefined) => void;
    readOnly: boolean;
}) {
    const current = useProductImage(tenantId, product);
    const chosen = useObjectUrl(picture);
    const shown = picture === undefined ? current : chosen;
    /** The window: with a picture to adjust, or to choose one. */
    const [dialog, setDialog] = useState<{ picture: OpenPicture | null } | null>(null);
    /** The uncut original of the new picture, to adjust it again. */
    const [original, setOriginal] = useState<OpenPicture | null>(null);
    const [over, setOver] = useState(false);

    const adjust = async (file: Blob) => {
        const opened = await readPicture(file);
        if (opened) setDialog({ picture: opened });
    };
    const click = async () => {
        if (!shown) setDialog({ picture: null });
        else if (picture && original) setDialog({ picture: original });
        else void adjust(await (await fetch(shown)).blob());
    };

    const paste = useRef<(e: ClipboardEvent) => void>(() => {});
    paste.current = (e) => {
        if (dialog) return; // the window takes it
        const file = pictureIn(e.clipboardData);
        if (!file) return;
        // Copied cells come as text and as a picture of them; in a text field the text is meant.
        const typing = e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement;
        if (typing && e.clipboardData?.getData('text/plain')) return;
        e.preventDefault();
        void adjust(file);
    };
    useEffect(() => {
        if (readOnly) return;
        const listen = (e: ClipboardEvent) => paste.current(e);
        document.addEventListener('paste', listen);
        return () => document.removeEventListener('paste', listen);
    }, [readOnly]);

    const box = 'flex h-32 w-32 items-center justify-center overflow-hidden rounded-xl border text-gray-400';
    if (readOnly) {
        return (
            <div className={`${box} shrink-0 border-gray-200`}>
                {shown ? <img src={shown} alt="Product" className="h-full w-full object-contain" /> : <Package className="h-7 w-7" />}
            </div>
        );
    }

    return (
        <div className="w-32 shrink-0">
            <button
                type="button"
                aria-label={shown ? 'Adjust picture' : 'Add picture'}
                title={shown ? 'Adjust picture' : undefined}
                onClick={() => void click()}
                onDragOver={(e) => { e.preventDefault(); setOver(true); }}
                onDragLeave={() => setOver(false)}
                onDrop={(e) => {
                    e.preventDefault();
                    setOver(false);
                    const file = pictureIn(e.dataTransfer);
                    if (file) void adjust(file);
                }}
                className={`${box} cursor-pointer hover:border-brand-400 hover:text-brand-600 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-300 ${over ? 'border-brand-500 bg-brand-50 text-brand-600' : 'border-gray-300'} ${shown ? 'bg-white' : 'border-dashed bg-gray-50'}`}
            >
                {shown ? <img src={shown} alt="Product" className="pointer-events-none h-full w-full object-contain" /> : (
                    <span className="pointer-events-none flex flex-col items-center gap-1 text-xs"><ImagePlus className="h-6 w-6" /> Add picture</span>
                )}
            </button>
            {shown && (
                <button type="button" onClick={() => { setOriginal(null); onChange(product?.imageVersion ? null : undefined); }} className="mt-1.5 w-full text-xs font-medium text-gray-500 hover:text-red-600">
                    Remove picture
                </button>
            )}

            {dialog && (
                <PictureDialog
                    picture={dialog.picture}
                    onDone={(result, from) => { setOriginal(from); onChange(result); setDialog(null); }}
                    onClose={() => setDialog(null)}
                />
            )}
        </div>
    );
}

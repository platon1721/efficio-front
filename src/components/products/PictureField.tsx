import { useEffect, useRef, useState, type ReactNode } from 'react';
import { ClipboardPaste, Crop, ImagePlus, Package, Trash2 } from 'lucide-react';
import { toast } from 'sonner';
import type { Product } from '../../types/api';
import { openPicture, pictureIn, wholePicture } from '../../utils/picture';
import { PictureCropper, type OpenPicture } from './PictureCropper';
import { useObjectUrl, useProductImage } from './useProductImage';

/** The browser lets a page read the clipboard only over HTTPS or on localhost; pasting with the keyboard works everywhere. */
const canReadClipboard = () => typeof navigator.clipboard?.read === 'function';

/** The product's picture: choose a file, drop it here or paste it, then cut it to fit. */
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
    const input = useRef<HTMLInputElement>(null);
    /** What is being cut now. The number makes a picture pasted over another start afresh. */
    const [cutting, setCutting] = useState<{ picture: OpenPicture; key: number } | null>(null);
    /** The uncut original of the new picture, to adjust it again. */
    const [original, setOriginal] = useState<OpenPicture | null>(null);
    const [over, setOver] = useState(false);

    const cut = (next: OpenPicture) => setCutting((now) => ({ picture: next, key: (now?.key ?? 0) + 1 }));
    const open = async (file: Blob | undefined) => {
        if (!file) return;
        try {
            cut({ source: await openPicture(file), view: wholePicture });
        } catch {
            toast.error("This picture can't be opened. Use a JPEG, PNG or WebP.");
        }
    };

    const paste = useRef<(e: ClipboardEvent) => void>(() => {});
    paste.current = (e) => {
        const file = pictureIn(e.clipboardData);
        if (!file) return;
        // Copied cells come as text and as a picture of them; in a text field the text is meant.
        const typing = e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement;
        if (typing && e.clipboardData?.getData('text/plain')) return;
        e.preventDefault();
        void open(file);
    };
    useEffect(() => {
        if (readOnly) return;
        const onPaste = (e: ClipboardEvent) => paste.current(e);
        document.addEventListener('paste', onPaste);
        return () => document.removeEventListener('paste', onPaste);
    }, [readOnly]);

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

    const adjust = async () => {
        if (picture && original) cut(original);
        else if (shown) void open(await (await fetch(shown)).blob());
    };

    const box = 'flex h-32 w-32 items-center justify-center overflow-hidden rounded-xl border bg-gray-50 text-gray-400';
    if (readOnly) {
        return (
            <div className={`${box} shrink-0 border-dashed border-gray-300`}>
                {shown ? <img src={shown} alt="Product" className="h-full w-full object-cover" /> : <Package className="h-7 w-7" />}
            </div>
        );
    }

    return (
        <div className="w-32 shrink-0">
            <button
                type="button"
                aria-label={shown ? 'Adjust picture' : 'Add picture'}
                onClick={() => (shown ? void adjust() : input.current?.click())}
                onDragOver={(e) => { e.preventDefault(); setOver(true); }}
                onDragLeave={() => setOver(false)}
                onDrop={(e) => {
                    e.preventDefault();
                    setOver(false);
                    const file = pictureIn(e.dataTransfer);
                    if (file) void open(file);
                    else toast.error('Drop a picture file here, or copy the picture and paste it.');
                }}
                className={`${box} cursor-pointer hover:border-brand-400 hover:text-brand-600 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-300 ${over ? 'border-brand-500 bg-brand-50 text-brand-600' : 'border-gray-300'} ${shown ? '' : 'border-dashed'}`}
            >
                {shown ? <img src={shown} alt="Product" className="pointer-events-none h-full w-full object-cover" /> : (
                    <span className="pointer-events-none flex flex-col items-center gap-1 px-2 text-xs">
                        <ImagePlus className="h-6 w-6" /> Add picture
                        <span className="text-[11px] leading-tight text-gray-400">choose, drop or paste</span>
                    </span>
                )}
            </button>
            <input
                ref={input}
                type="file"
                accept="image/jpeg,image/png,image/webp"
                aria-label="Product picture"
                tabIndex={-1}
                className="hidden"
                onChange={(e) => { void open(e.target.files?.[0]); e.target.value = ''; }}
            />
            <div className="mt-1.5 flex justify-center gap-0.5">
                {shown && <Tool title="Adjust picture" onClick={() => void adjust()}><Crop className="h-4 w-4" /></Tool>}
                {shown && <Tool title="Choose another picture" onClick={() => input.current?.click()}><ImagePlus className="h-4 w-4" /></Tool>}
                {canReadClipboard() && <Tool title="Paste picture" onClick={() => void pasteByButton()}><ClipboardPaste className="h-4 w-4" /></Tool>}
                {shown && (
                    <Tool title="Remove picture" danger onClick={() => { setOriginal(null); onChange(product?.imageVersion ? null : undefined); }}>
                        <Trash2 className="h-4 w-4" />
                    </Tool>
                )}
            </div>

            {cutting && (
                <PictureCropper
                    key={cutting.key}
                    picture={cutting.picture}
                    onDone={(result, from) => { setOriginal(from); onChange(result); setCutting(null); }}
                    onClose={() => setCutting(null)}
                />
            )}
        </div>
    );
}

function Tool({ title, danger = false, onClick, children }: { title: string; danger?: boolean; onClick: () => void; children: ReactNode }) {
    return (
        <button type="button" title={title} aria-label={title} onClick={onClick} className={`rounded-lg p-1.5 text-gray-500 ${danger ? 'hover:bg-red-50 hover:text-red-600' : 'hover:bg-gray-100 hover:text-gray-800'}`}>
            {children}
        </button>
    );
}

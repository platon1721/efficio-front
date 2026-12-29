import { useState } from 'react';
import { createPortal } from 'react-dom';
import { Pencil, X } from 'lucide-react';
import type { Product } from '../../types/api';
import { Overlay } from '../ui';
import { ProductImage } from './ProductImage';

type Pictured = Pick<Product, 'id' | 'name' | 'imageVersion'>;

/** The small picture in a list; a click shows it large. Without a picture there is nothing to open. */
export function ProductPicture({ tenantId, product, onEdit, onOpen }: {
    tenantId: string;
    product: Pictured;
    /** Opens the product to change it, for those who may. */
    onEdit?: () => void;
    /** What a click does when there is no picture. */
    onOpen?: () => void;
}) {
    const [large, setLarge] = useState(false);
    if (!product.imageVersion) {
        const none = <ProductImage tenantId={tenantId} product={product} />;
        // The name beside it opens the product too, so this one is only for the mouse.
        return onOpen ? <button type="button" tabIndex={-1} aria-hidden onClick={onOpen}>{none}</button> : none;
    }
    return (
        <>
            <button
                type="button"
                aria-label={`Show the picture of ${product.name}`}
                title="Show picture"
                onClick={() => setLarge(true)}
                className="shrink-0 cursor-zoom-in rounded-xl transition hover:ring-2 hover:ring-brand-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-400"
            >
                <ProductImage tenantId={tenantId} product={product} />
            </button>
            {large && createPortal(
                <Overlay onDismiss={() => setLarge(false)}>
                    <div role="dialog" aria-label={product.name} className="flex max-h-[95vh] w-full max-w-xl flex-col rounded-2xl bg-white shadow-xl">
                        <div className="flex items-center justify-between gap-3 border-b border-gray-100 px-5 py-4">
                            <h2 className="min-w-0 break-words font-semibold text-gray-900">{product.name}</h2>
                            <button type="button" autoFocus aria-label="Close" onClick={() => setLarge(false)} className="rounded p-1 text-gray-400 hover:bg-gray-100"><X className="h-5 w-5" /></button>
                        </div>
                        <div className="flex min-h-0 justify-center p-5">
                            <ProductImage tenantId={tenantId} product={product} className="aspect-square w-full max-w-[min(32rem,65vh)] border-0!" />
                        </div>
                        {onEdit && (
                            <div className="flex justify-end border-t border-gray-100 px-5 py-4">
                                <button type="button" onClick={() => { setLarge(false); onEdit(); }} className="inline-flex items-center gap-1.5 rounded-lg border border-gray-300 px-3 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50">
                                    <Pencil className="h-4 w-4" /> Edit product
                                </button>
                            </div>
                        )}
                    </div>
                </Overlay>,
                document.body,
            )}
        </>
    );
}

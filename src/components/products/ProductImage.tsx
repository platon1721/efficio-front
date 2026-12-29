import { Package } from 'lucide-react';
import type { Product } from '../../types/api';
import { useProductImage } from './useProductImage';

/** The product's picture in a square, or a box icon when it has none. */
export function ProductImage({ tenantId, product, className = 'h-12 w-12' }: { tenantId: string; product: Pick<Product, 'id' | 'imageVersion'>; className?: string }) {
    const url = useProductImage(tenantId, product);
    return (
        <span className={`flex shrink-0 items-center justify-center overflow-hidden rounded-xl text-gray-300 ${url ? 'border border-gray-200 bg-white' : 'bg-gray-100'} ${className}`}>
            {url ? <img src={url} alt="" className="h-full w-full object-contain" /> : <Package className="h-5 w-5" />}
        </span>
    );
}

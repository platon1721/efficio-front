import { useEffect, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { productsApi } from '../../api/products';
import type { Product } from '../../types/api';

/** An address for showing a picture held in memory, released when it is no longer needed. */
export function useObjectUrl(blob: Blob | null | undefined) {
    const [url, setUrl] = useState<string>();
    useEffect(() => {
        if (!blob) { setUrl(undefined); return; }
        const next = URL.createObjectURL(blob);
        setUrl(next);
        return () => URL.revokeObjectURL(next);
    }, [blob]);
    return url;
}

/** The picture of a product or, with a variant's name, of that variant; the version is the variant's then. */
export function useProductImage(tenantId: string, product: Pick<Product, 'id' | 'imageVersion'> | undefined, variant?: string) {
    const { data } = useQuery({
        queryKey: ['product-image', product?.id, product?.imageVersion],
        queryFn: () => productsApi.getImage(tenantId, product!.id, product!.imageVersion!, variant),
        enabled: !!product?.imageVersion,
        staleTime: Infinity, // a new picture has a new version
        retry: false,
    });
    return useObjectUrl(product?.imageVersion ? data : null);
}

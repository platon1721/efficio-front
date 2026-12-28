import { useQuery } from '@tanstack/react-query';
import { productTypesApi, productsApi, unitsApi } from '../../api/products';

/** The company's products with the types and units they refer to. */
export function useProductData(tenantId: string | undefined) {
    const enabled = !!tenantId;
    const products = useQuery({ queryKey: ['products', tenantId], queryFn: () => productsApi.getAll(tenantId!), enabled });
    const types = useQuery({ queryKey: ['product-types', tenantId], queryFn: () => productTypesApi.getAll(tenantId!), enabled });
    const units = useQuery({ queryKey: ['units', tenantId], queryFn: () => unitsApi.getAll(tenantId!), enabled });
    return {
        products: products.data ?? [],
        types: types.data ?? [],
        units: units.data ?? [],
        isLoading: products.isLoading || types.isLoading || units.isLoading,
        isError: products.isError || types.isError || units.isError,
    };
}

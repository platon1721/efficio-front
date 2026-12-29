import api from './client';
import type {
    Product, ProductType, SaveProductRequest, SaveProductTypeRequest, SaveUnitRequest, Unit,
} from '../types/api';

const base = (tenantId: string) => `/tenants/${tenantId}`;

/** Lists where each thing is created, changed and deleted the same way. */
function crud<T, TSave>(path: string) {
    return {
        getAll: async (tenantId: string): Promise<T[]> => (await api.get<T[]>(`${base(tenantId)}/${path}`)).data,
        /** Creates it, or changes the one with the id. */
        save: async (tenantId: string, id: string | undefined, request: TSave): Promise<T> =>
            (id
                ? await api.put<T>(`${base(tenantId)}/${path}/${id}`, request)
                : await api.post<T>(`${base(tenantId)}/${path}`, request)).data,
        delete: async (tenantId: string, id: string): Promise<void> => {
            await api.delete(`${base(tenantId)}/${path}/${id}`);
        },
    };
}

export const unitsApi = crud<Unit, SaveUnitRequest>('units');
export const productTypesApi = crud<ProductType, SaveProductTypeRequest>('product-types');

export const productsApi = {
    ...crud<Product, SaveProductRequest>('products'),

    /** The picture needs the login too, so it is fetched rather than linked to. */
    getImage: async (tenantId: string, id: string, version: string, variant?: string): Promise<Blob> =>
        (await api.get<Blob>(`${base(tenantId)}/products/${id}/image`, { params: { v: version, variant }, responseType: 'blob' })).data,

    setImage: async (tenantId: string, id: string, image: Blob): Promise<Product> => {
        const form = new FormData();
        form.append('file', image, 'picture.jpg');
        return (await api.put<Product>(`${base(tenantId)}/products/${id}/image`, form, {
            headers: { 'Content-Type': 'multipart/form-data' },
        })).data;
    },

    setVariantImage: async (tenantId: string, id: string, variant: string, image: Blob): Promise<Product> => {
        const form = new FormData();
        form.append('file', image, 'picture.jpg');
        return (await api.put<Product>(`${base(tenantId)}/products/${id}/variant-image`, form, {
            params: { variant },
            headers: { 'Content-Type': 'multipart/form-data' },
        })).data;
    },

    removeImage: async (tenantId: string, id: string): Promise<Product> =>
        (await api.delete<Product>(`${base(tenantId)}/products/${id}/image`)).data,
};

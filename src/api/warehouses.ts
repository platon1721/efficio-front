import api from './client';
import type { Warehouse } from '../types/api';

export const warehousesApi = {
    /** The warehouses the user may look into. */
    getAll: async (tenantId: string): Promise<Warehouse[]> => {
        const { data } = await api.get<Warehouse[]>(`/tenants/${tenantId}/warehouses`);
        return data;
    },
};

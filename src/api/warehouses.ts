import api from './client';
import type { CountEntry, Inventory, InventoryListItem, InventorySummary, Option, SharedInventory, Warehouse, WarehouseItem, WarehousePlace } from '../types/api';

const base = (tenantId: string) => `/tenants/${tenantId}/warehouses`;

export const warehousesApi = {
    /** The warehouses the user may look into. */
    getAll: async (tenantId: string): Promise<Warehouse[]> => (await api.get<Warehouse[]>(base(tenantId))).data,

    /** Where the user may add a warehouse; empty for most people. */
    getPlaces: async (tenantId: string): Promise<WarehousePlace[]> => (await api.get<WarehousePlace[]>(`${base(tenantId)}/places`)).data,

    create: async (tenantId: string, request: { name: string; description?: string; parentId: string }): Promise<{ id: string }> =>
        (await api.post<{ id: string }>(base(tenantId), request)).data,

    getProducts: async (tenantId: string, id: string): Promise<WarehouseItem[]> =>
        (await api.get<WarehouseItem[]>(`${base(tenantId)}/${id}/products`)).data,

    addProducts: async (tenantId: string, id: string, productIds: string[]): Promise<{ added: number }> =>
        (await api.post<{ added: number }>(`${base(tenantId)}/${id}/products`, { productIds })).data,

    removeProduct: async (tenantId: string, id: string, productId: string): Promise<void> => {
        await api.delete(`${base(tenantId)}/${id}/products/${productId}`);
    },

    /** People who can be asked to help with an inventory. */
    getPeople: async (tenantId: string, id: string): Promise<Option[]> =>
        (await api.get<Option[]>(`${base(tenantId)}/${id}/people`)).data,

    getInventories: async (tenantId: string, id: string): Promise<InventorySummary[]> =>
        (await api.get<InventorySummary[]>(`${base(tenantId)}/${id}/inventories`)).data,
};

const inventory = (tenantId: string, id: string) => `/tenants/${tenantId}/inventories/${id}`;

/** Every change answers with the inventory as it is after it. */
export const inventoriesApi = {
    /** All inventories the user runs or helps with. */
    getAll: async (tenantId: string): Promise<InventoryListItem[]> =>
        (await api.get<InventoryListItem[]>(`/tenants/${tenantId}/inventories`)).data,

    /** Several warehouses make a shared inventory. */
    start: async (tenantId: string, request: { warehouseIds: string[]; name?: string; participantIds: string[]; comment?: string }): Promise<{ id: string; isShared: boolean }> =>
        (await api.post<{ id: string; isShared: boolean }>(`/tenants/${tenantId}/inventories`, request)).data,

    get: async (tenantId: string, id: string): Promise<Inventory> => (await api.get<Inventory>(inventory(tenantId, id))).data,

    /** Products of the company that the warehouse doesn't keep. */
    getOtherProducts: async (tenantId: string, id: string): Promise<WarehouseItem[]> =>
        (await api.get<WarehouseItem[]>(`${inventory(tenantId, id)}/other-products`)).data,

    /** addToWarehouse puts a product the warehouse doesn't keep yet on its list. */
    count: async (tenantId: string, id: string, productId: string, entries: CountEntry[], addToWarehouse = false): Promise<Inventory> =>
        (await api.post<Inventory>(`${inventory(tenantId, id)}/entries`, { productId, entries, addToWarehouse })).data,

    removeEntry: async (tenantId: string, id: string, entryId: string): Promise<Inventory> =>
        (await api.delete<Inventory>(`${inventory(tenantId, id)}/entries/${entryId}`)).data,

    setParticipants: async (tenantId: string, id: string, participantIds: string[]): Promise<Inventory> =>
        (await api.put<Inventory>(`${inventory(tenantId, id)}/participants`, { participantIds })).data,

    complete: async (tenantId: string, id: string): Promise<Inventory> =>
        (await api.post<Inventory>(`${inventory(tenantId, id)}/complete`)).data,

    cancel: async (tenantId: string, id: string): Promise<void> => {
        await api.delete(inventory(tenantId, id));
    },

    getExcel: async (tenantId: string, id: string): Promise<Blob> =>
        (await api.get<Blob>(`${inventory(tenantId, id)}/excel`, { responseType: 'blob' })).data,
};

/** Several warehouses counted together. Counting itself goes to the inventory of each warehouse. */
export const sharedInventoriesApi = {
    get: async (tenantId: string, id: string): Promise<SharedInventory> =>
        (await api.get<SharedInventory>(inventory(tenantId, `shared/${id}`))).data,

    setParticipants: async (tenantId: string, id: string, participantIds: string[]): Promise<SharedInventory> =>
        (await api.put<SharedInventory>(`${inventory(tenantId, `shared/${id}`)}/participants`, { participantIds })).data,

    complete: async (tenantId: string, id: string): Promise<SharedInventory> =>
        (await api.post<SharedInventory>(`${inventory(tenantId, `shared/${id}`)}/complete`)).data,

    cancel: async (tenantId: string, id: string): Promise<void> => {
        await api.delete(inventory(tenantId, `shared/${id}`));
    },

    getExcel: async (tenantId: string, id: string): Promise<Blob> =>
        (await api.get<Blob>(`${inventory(tenantId, `shared/${id}`)}/excel`, { responseType: 'blob' })).data,
};

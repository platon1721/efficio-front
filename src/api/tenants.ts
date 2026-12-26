import api from './client';
import type {
    Tenant,
    TenantModule,
    CreateTenantRequest,
    UpdateTenantRequest,
} from '../types/api';

export const tenantsApi = {
    getAll: async (): Promise<Tenant[]> => {
        const response = await api.get<Tenant[]>('/Tenants');
        return response.data;
    },

    getById: async (id: string): Promise<Tenant> => {
        const response = await api.get<Tenant>(`/Tenants/${id}`);
        return response.data;
    },

    getByCode: async (code: string): Promise<Tenant> => {
        const response = await api.get<Tenant>(`/Tenants/by-code/${code}`);
        return response.data;
    },

    /** A free code made from the company's name. */
    suggestCode: async (name: string): Promise<string> => {
        const response = await api.get<{ code: string }>('/Tenants/suggest-code', { params: { name } });
        return response.data.code;
    },

    create: async (data: CreateTenantRequest): Promise<Tenant> => {
        const response = await api.post<Tenant>('/Tenants', data);
        return response.data;
    },

    update: async (id: string, data: UpdateTenantRequest): Promise<Tenant> => {
        const response = await api.put<Tenant>(`/Tenants/${id}`, data);
        return response.data;
    },

    delete: async (id: string): Promise<void> => {
        await api.delete(`/Tenants/${id}`);
    },

    suspend: async (id: string): Promise<Tenant> => {
        const response = await api.post<Tenant>(`/Tenants/${id}/suspend`);
        return response.data;
    },

    activate: async (id: string): Promise<Tenant> => {
        const response = await api.post<Tenant>(`/Tenants/${id}/activate`);
        return response.data;
    },

    getModules: async (id: string): Promise<TenantModule[]> => {
        const response = await api.get<TenantModule[]>(`/tenants/${id}/modules`);
        return response.data;
    },

    /** Switches a module on, or changes when it ends (null: stays on). */
    setModule: async (id: string, code: string, expiresAt: string | null): Promise<TenantModule> => {
        const response = await api.put<TenantModule>(`/tenants/${id}/modules/${code}`, { expiresAt });
        return response.data;
    },

    removeModule: async (id: string, code: string): Promise<void> => {
        await api.delete(`/tenants/${id}/modules/${code}`);
    },
};

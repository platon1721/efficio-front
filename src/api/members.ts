import api from './client';
import type { TenantMember } from '../types/api';

export const membersApi = {
    getByTenant: async (tenantId: string): Promise<TenantMember[]> => {
        const { data } = await api.get<TenantMember[]>(`/tenants/${tenantId}/members`);
        return data;
    },

    inviteByEmail: async (tenantId: string, email: string): Promise<void> => {
        await api.post(`/tenants/${tenantId}/memberships/invite-by-email`, { email });
    },

    /** They keep their roles but can't use the company until activated. */
    suspend: async (tenantId: string, userId: string): Promise<void> => {
        await api.post(`/tenants/${tenantId}/memberships/${userId}/suspend`);
    },

    activate: async (tenantId: string, userId: string): Promise<void> => {
        await api.post(`/tenants/${tenantId}/memberships/${userId}/activate`);
    },

    /** Removes the person and their roles, or takes back an invitation. */
    remove: async (tenantId: string, userId: string): Promise<void> => {
        await api.delete(`/tenants/${tenantId}/memberships/${userId}`);
    },
};

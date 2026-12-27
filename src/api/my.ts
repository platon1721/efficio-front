import api from './client';
import type {CompanyAccess, MyContext, MyInvitation, MyPermissions} from '../types/api';

export const myApi = {
    getContext: async (): Promise<MyContext> => {
        const { data } = await api.get<MyContext>('/my/context');
        return data;
    },

    getPermissions: async (departmentId: string): Promise<MyPermissions> => {
        const { data } = await api.get<MyPermissions>('/my/permissions', {
            params: { departmentId },
        });
        return data;
    },

    getCompanyAccess: async (tenantId: string): Promise<CompanyAccess> => {
        const { data } = await api.get<CompanyAccess>('/my/company-access', { params: { tenantId } });
        return data;
    },

    getInvitations: async (): Promise<MyInvitation[]> => {
        const { data } = await api.get<MyInvitation[]>('/my/invitations');
        return data;
    },
    acceptInvitation: async (tenantId: string): Promise<void> => {
        await api.post(`/my/invitations/${tenantId}/accept`);
    },
    declineInvitation: async (tenantId: string): Promise<void> => {
        await api.post(`/my/invitations/${tenantId}/decline`);
    },
};
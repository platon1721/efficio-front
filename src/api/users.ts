import api from './client';
import type { UserLookup } from '../types/api';

export const usersApi = {
    lookupByEmail: async (tenantId: string, email: string): Promise<UserLookup> => {
        const { data } = await api.get<UserLookup>(`/tenants/${tenantId}/users/lookup`, { params: { email } });
        return data;
    },
};
import api from './client';
import type { UserLookup } from '../types/api';

export const usersApi = {
    lookupByEmail: async (email: string): Promise<UserLookup> => {
        const { data } = await api.get<UserLookup>('/users/lookup', { params: { email } });
        return data;
    },
};
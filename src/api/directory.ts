import api from './client';
import type { Option } from '../types/api';

/** Names to pick from when making a task or feedback. */
export const directoryApi = {
    departments: async (tenantId: string): Promise<Option[]> => {
        const { data } = await api.get<Option[]>(`/tenants/${tenantId}/directory/departments`);
        return data;
    },

    /** Active people of the company, or of one department. */
    people: async (tenantId: string, departmentId?: string): Promise<Option[]> => {
        const { data } = await api.get<Option[]>(`/tenants/${tenantId}/directory/people`, { params: { departmentId } });
        return data;
    },
};

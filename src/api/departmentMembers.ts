import api from './client';
import type { DepartmentMember } from '../types/api';

export const departmentMembersApi = {
    getByDepartment: async (tenantId: string, departmentId: string): Promise<DepartmentMember[]> => {
        const { data } = await api.get<DepartmentMember[]>(
            `/tenants/${tenantId}/departments/${departmentId}/members`
        );
        return data;
    },

    /** Also changes the role of someone who already works here. */
    add: async (tenantId: string, departmentId: string, userId: string, roleId: string): Promise<void> => {
        await api.post(`/tenants/${tenantId}/departments/${departmentId}/members`, { userId, roleId });
    },

    remove: async (tenantId: string, departmentId: string, userId: string): Promise<void> => {
        await api.delete(`/tenants/${tenantId}/departments/${departmentId}/members/${userId}`);
    },
};
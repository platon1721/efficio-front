import api from './client';
import type { AssignableRole, DepartmentMember, MemberCandidate } from '../types/api';

export const departmentMembersApi = {
    getByDepartment: async (tenantId: string, departmentId: string): Promise<DepartmentMember[]> => {
        const { data } = await api.get<DepartmentMember[]>(
            `/tenants/${tenantId}/departments/${departmentId}/members`
        );
        return data;
    },

    getCandidates: async (tenantId: string, departmentId: string): Promise<MemberCandidate[]> => {
        const { data } = await api.get<MemberCandidate[]>(`/tenants/${tenantId}/departments/${departmentId}/members/candidates`);
        return data;
    },

    getRoles: async (tenantId: string, departmentId: string): Promise<AssignableRole[]> => {
        const { data } = await api.get<AssignableRole[]>(`/tenants/${tenantId}/departments/${departmentId}/members/roles`);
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
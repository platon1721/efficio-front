import api from './client';
import type {
    Task,
    CreateTaskRequest,
    CreateTaskResponse,
    UpdateTaskRequest,
} from '../types/api';

const base = (tenantId: string) => `/tenants/${tenantId}/tasks`;

export const tasksApi = {
    getByTenant: async (tenantId: string): Promise<Task[]> => {
        const { data } = await api.get<Task[]>(base(tenantId));
        return data;
    },

    getById: async (tenantId: string, id: string): Promise<Task> => {
        const { data } = await api.get<Task>(`${base(tenantId)}/${id}`);
        return data;
    },

    create: async (tenantId: string, payload: CreateTaskRequest): Promise<CreateTaskResponse> => {
        const { data } = await api.post<CreateTaskResponse>(base(tenantId), payload);
        return data;
    },

    update: async (tenantId: string, id: string, payload: UpdateTaskRequest): Promise<Task> => {
        const { data } = await api.put<Task>(`${base(tenantId)}/${id}`, payload);
        return data;
    },

    claim: async (tenantId: string, id: string): Promise<Task> => {
        const { data } = await api.post<Task>(`${base(tenantId)}/${id}/claim`);
        return data;
    },

    submit: async (tenantId: string, id: string, notes?: string): Promise<Task> => {
        const { data } = await api.post<Task>(`${base(tenantId)}/${id}/submit`, { notes });
        return data;
    },

    approve: async (tenantId: string, id: string, comment?: string): Promise<Task> => {
        const { data } = await api.post<Task>(`${base(tenantId)}/${id}/approve`, { comment });
        return data;
    },

    reject: async (tenantId: string, id: string, comment: string): Promise<Task> => {
        const { data } = await api.post<Task>(`${base(tenantId)}/${id}/reject`, { comment });
        return data;
    },

    cancel: async (tenantId: string, id: string): Promise<Task> => {
        const { data } = await api.post<Task>(`${base(tenantId)}/${id}/cancel`);
        return data;
    },

    restore: async (tenantId: string, id: string): Promise<Task> => {
        const { data } = await api.post<Task>(`${base(tenantId)}/${id}/restore`);
        return data;
    },

    /** Deleting the last subtask also deletes its parent; that needs confirmParentDelete. */
    remove: async (tenantId: string, id: string, confirmParentDelete = false): Promise<void> => {
        await api.delete(`${base(tenantId)}/${id}`, { params: { confirmParentDelete } });
    },
};

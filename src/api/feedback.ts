import api from './client';
import type { Feedback, CreateFeedbackRequest } from '../types/api';

export const feedbackApi = {
    getByTenant: async (tenantId: string): Promise<Feedback[]> => {
        const { data } = await api.get<Feedback[]>(`/tenants/${tenantId}/feedback`);
        return data;
    },

    getById: async (tenantId: string, id: string): Promise<Feedback> => {
        const { data } = await api.get<Feedback>(`/tenants/${tenantId}/feedback/${id}`);
        return data;
    },

    create: async (tenantId: string, payload: CreateFeedbackRequest): Promise<Feedback> => {
        const { data } = await api.post<Feedback>(`/tenants/${tenantId}/feedback`, payload);
        return data;
    },

    remove: async (tenantId: string, id: string): Promise<void> => {
        await api.delete(`/tenants/${tenantId}/feedback/${id}`);
    },
};
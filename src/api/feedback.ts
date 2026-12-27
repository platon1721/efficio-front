import api from './client';
import type { Feedback, CreateFeedbackRequest, FeedbackComment, UpdateFeedbackRequest } from '../types/api';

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

    /** The author's corrections, until someone has reviewed it. */
    update: async (tenantId: string, id: string, payload: UpdateFeedbackRequest): Promise<Feedback> => {
        const { data } = await api.put<Feedback>(`/tenants/${tenantId}/feedback/${id}`, payload);
        return data;
    },

    /** Gives or changes the official response. */
    respond: async (tenantId: string, id: string, response: string): Promise<Feedback> => {
        const { data } = await api.put<Feedback>(`/tenants/${tenantId}/feedback/${id}/response`, { response });
        return data;
    },

    review: async (tenantId: string, id: string): Promise<Feedback> => {
        const { data } = await api.post<Feedback>(`/tenants/${tenantId}/feedback/${id}/review`);
        return data;
    },

    close: async (tenantId: string, id: string): Promise<Feedback> => {
        const { data } = await api.post<Feedback>(`/tenants/${tenantId}/feedback/${id}/close`);
        return data;
    },

    remove: async (tenantId: string, id: string): Promise<void> => {
        await api.delete(`/tenants/${tenantId}/feedback/${id}`);
    },

    getComments: async (tenantId: string, id: string): Promise<FeedbackComment[]> => {
        const { data } = await api.get<FeedbackComment[]>(`/tenants/${tenantId}/feedback/${id}/comments`);
        return data;
    },

    addComment: async (tenantId: string, id: string, body: string): Promise<FeedbackComment> => {
        const { data } = await api.post<FeedbackComment>(`/tenants/${tenantId}/feedback/${id}/comments`, { body });
        return data;
    },

    editComment: async (tenantId: string, id: string, commentId: string, body: string): Promise<FeedbackComment> => {
        const { data } = await api.put<FeedbackComment>(`/tenants/${tenantId}/feedback/${id}/comments/${commentId}`, { body });
        return data;
    },

    deleteComment: async (tenantId: string, id: string, commentId: string): Promise<void> => {
        await api.delete(`/tenants/${tenantId}/feedback/${id}/comments/${commentId}`);
    },
};

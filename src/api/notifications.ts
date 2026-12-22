import api from './client';
import type { Notification } from '../types/api';

export const notificationsApi = {
    getAll: async (unreadOnly = false): Promise<Notification[]> => {
        const { data } = await api.get<Notification[]>('/my/notifications', {
            params: { unreadOnly },
        });
        return data;
    },

    getUnreadCount: async (): Promise<number> => {
        const { data } = await api.get<{ count: number }>('/my/notifications/unread-count');
        return data.count;
    },

    markRead: async (id: string): Promise<void> => {
        await api.post(`/my/notifications/${id}/read`);
    },

    markAllRead: async (): Promise<void> => {
        await api.post('/my/notifications/read-all');
    },
};
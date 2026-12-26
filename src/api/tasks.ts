import api from './client';
import type {
    Task,
    CreateTaskRequest,
    CreateTaskResponse,
    UpdateTaskRequest,
    TaskComment,
    SaveDraftRequest,
    SaveDraftResponse,
    Recurrence,
    RepeatScope,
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

    /** With scope "following" later repeats are cancelled too and the series ends here. */
    cancel: async (tenantId: string, id: string, scope?: RepeatScope): Promise<Task> => {
        const { data } = await api.post<Task>(`${base(tenantId)}/${id}/cancel`, undefined, { params: { scope } });
        return data;
    },

    restore: async (tenantId: string, id: string): Promise<Task> => {
        const { data } = await api.post<Task>(`${base(tenantId)}/${id}/restore`);
        return data;
    },

    /** Deleting the last subtask also deletes its parent; that needs confirmParentDelete. */
    remove: async (tenantId: string, id: string, confirmParentDelete = false, scope?: RepeatScope): Promise<void> => {
        await api.delete(`${base(tenantId)}/${id}`, { params: { confirmParentDelete, scope } });
    },

    /** New repeat rule from this repeat on; later untouched repeats are recreated. */
    changeRecurrence: async (tenantId: string, id: string, recurrence: Recurrence): Promise<Task> => {
        const { data } = await api.put<Task>(`${base(tenantId)}/${id}/recurrence`, { recurrence });
        return data;
    },

    /** Stop repeating after this repeat; later ones go, completed ones stay. */
    stopRecurrence: async (tenantId: string, id: string): Promise<Task> => {
        const { data } = await api.delete<Task>(`${base(tenantId)}/${id}/recurrence`);
        return data;
    },

    /** Start a draft; only its creator sees it. */
    createDraft: async (tenantId: string, payload: SaveDraftRequest): Promise<SaveDraftResponse> => {
        const { data } = await api.post<SaveDraftResponse>(`${base(tenantId)}/drafts`, payload);
        return data;
    },

    /** Save the whole draft (subtasks included). */
    saveDraft: async (tenantId: string, id: string, payload: SaveDraftRequest): Promise<SaveDraftResponse> => {
        const { data } = await api.put<SaveDraftResponse>(`${base(tenantId)}/drafts/${id}`, payload);
        return data;
    },

    /** Check the draft and make it live with its subtasks. */
    publish: async (tenantId: string, id: string): Promise<Task> => {
        const { data } = await api.post<Task>(`${base(tenantId)}/${id}/publish`);
        return data;
    },

    /** Owner sets a new future deadline: extend, or reopen an overdue task. */
    changeDeadline: async (tenantId: string, id: string, deadline: string, reason?: string): Promise<Task> => {
        const { data } = await api.post<Task>(`${base(tenantId)}/${id}/deadline`, { deadline, reason });
        return data;
    },

    /** Assignee asks for more time; the deadline changes only if the owner approves. */
    requestExtension: async (tenantId: string, id: string, proposedDeadline: string, reason: string): Promise<Task> => {
        const { data } = await api.post<Task>(`${base(tenantId)}/${id}/extension-requests`, { proposedDeadline, reason });
        return data;
    },

    decideExtension: async (
        tenantId: string, id: string, approve: boolean, deadline?: string, comment?: string,
    ): Promise<Task> => {
        const { data } = await api.post<Task>(`${base(tenantId)}/${id}/extension-requests/decision`, { approve, deadline, comment });
        return data;
    },

    getComments: async (tenantId: string, id: string): Promise<TaskComment[]> => {
        const { data } = await api.get<TaskComment[]>(`${base(tenantId)}/${id}/comments`);
        return data;
    },

    addComment: async (
        tenantId: string, id: string, body: string, opts: { isQuestion?: boolean; parentCommentId?: string } = {},
    ): Promise<TaskComment[]> => {
        const { data } = await api.post<TaskComment[]>(`${base(tenantId)}/${id}/comments`, { body, ...opts });
        return data;
    },

    editComment: async (tenantId: string, id: string, commentId: string, body: string): Promise<TaskComment[]> => {
        const { data } = await api.put<TaskComment[]>(`${base(tenantId)}/${id}/comments/${commentId}`, { body });
        return data;
    },

    deleteComment: async (tenantId: string, id: string, commentId: string): Promise<void> => {
        await api.delete(`${base(tenantId)}/${id}/comments/${commentId}`);
    },
};

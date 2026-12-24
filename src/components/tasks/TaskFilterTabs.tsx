import type { TabItem } from '../ui';
import type { Task, TaskPriority } from '../../types/api';
import { isDueToday } from '../../utils/taskTiming';

export type TaskScope = 'all' | 'mine' | 'review' | 'pool' | 'created' | 'drafts';
export type TaskStateFilter =
    | 'any' | 'open' | 'today' | 'Scheduled' | 'Active' | 'WaitingForReview' | 'Rejected' | 'overdue' | 'Completed' | 'Cancelled';
export type TaskSort = 'deadline' | 'priority' | 'newest' | 'title';

export interface TaskExtraFilters {
    priorities: TaskPriority[];
    assigneeId: string | null;
}

export const noExtraFilters: TaskExtraFilters = { priorities: [], assigneeId: null };

export const stateOptions: { value: TaskStateFilter; label: string }[] = [
    { value: 'any', label: 'Any status' },
    { value: 'open', label: 'Open work' },
    { value: 'Active', label: 'Active' },
    { value: 'Scheduled', label: 'Scheduled' },
    { value: 'WaitingForReview', label: 'In review' },
    { value: 'Rejected', label: 'Sent back' },
    { value: 'overdue', label: 'Overdue' },
    { value: 'today', label: 'Due today' },
    { value: 'Completed', label: 'Completed' },
    { value: 'Cancelled', label: 'Cancelled' },
];

export const sortOptions: { value: TaskSort; label: string }[] = [
    { value: 'deadline', label: 'Deadline' },
    { value: 'priority', label: 'Priority' },
    { value: 'newest', label: 'Newest' },
    { value: 'title', label: 'Title' },
];

const scopes: { key: TaskScope; label: string; showCount: boolean }[] = [
    { key: 'all', label: 'All tasks', showCount: false },
    { key: 'mine', label: 'Assigned to me', showCount: false },
    { key: 'review', label: 'To review', showCount: true },
    { key: 'pool', label: 'Free to claim', showCount: true },
    { key: 'created', label: 'Created by me', showCount: false },
    { key: 'drafts', label: 'Drafts', showCount: true },
];

/** True when the task (or one of its subtasks) matches the scope for this user. */
export function matchesScope(t: Task, scope: TaskScope, userId?: string): boolean {
    // Drafts live only in their own tab.
    if (scope === 'drafts') return t.status === 'Draft';
    if (t.status === 'Draft') return false;
    switch (scope) {
        case 'mine': return t.assignees.some((a) => a.userId === userId);
        case 'review': return t.reviewer?.userId === userId || t.subTasks.some((s) => s.reviewer?.userId === userId);
        case 'pool': return t.isInPool || t.subTasks.some((s) => s.isInPool);
        case 'created': return t.authorId === userId;
        default: return true;
    }
}

export function matchesState(t: Task, state: TaskStateFilter): boolean {
    switch (state) {
        case 'open': return t.status !== 'Completed' && t.status !== 'Cancelled' && t.status !== 'Draft';
        case 'overdue': return t.isOverdue;
        case 'today': return isDueToday(t);
        case 'any': return true;
        // A result waiting for review or sent back can sit on a subtask: show its parent too.
        case 'WaitingForReview':
        case 'Rejected':
            return t.displayStatus === state || t.subTasks.some((sub) => sub.displayStatus === state);
        default: return t.displayStatus === state;
    }
}

export function matchesExtra(t: Task, f: TaskExtraFilters): boolean {
    if (f.priorities.length > 0 && !f.priorities.includes(t.priority)) return false;
    if (f.assigneeId && !t.assignees.some((a) => a.userId === f.assigneeId)) return false;
    return true;
}

/** Live search over title, description, department and people. */
export function matchesSearch(t: Task, q: string): boolean {
    const s = q.trim().toLowerCase();
    if (!s) return true;
    const hay = [
        t.title, t.description, t.departmentName, t.reviewer?.name,
        ...t.assignees.map((a) => a.name), ...t.subTasks.map((x) => x.title),
    ];
    return hay.some((v) => v?.toLowerCase().includes(s));
}

const finished = (t: Task) => t.status === 'Completed' || t.status === 'Cancelled';
const time = (iso?: string) => (iso ? new Date(iso).getTime() : Infinity);
const priorityRank: Record<TaskPriority, number> = { High: 0, Medium: 1, Low: 2 };

/** Finished work always sinks to the bottom; the chosen order applies above it. */
export function compareTasks(sort: TaskSort) {
    return (a: Task, b: Task): number => {
        const fa = finished(a) ? 1 : 0;
        const fb = finished(b) ? 1 : 0;
        if (fa !== fb) return fa - fb;
        switch (sort) {
            case 'priority':
                return priorityRank[a.priority] - priorityRank[b.priority] || time(a.deadline) - time(b.deadline);
            case 'newest':
                return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
            case 'title':
                return a.title.localeCompare(b.title);
            default:
                if (a.isOverdue !== b.isOverdue) return a.isOverdue ? -1 : 1;
                return time(a.deadline) - time(b.deadline);
        }
    };
}

/**
 * Whose tasks. Only the tabs that ask for action show a count, and only above
 * zero; the Drafts tab appears only while you have drafts (or are on it).
 */
export function scopeTabs(counts: Record<TaskScope, number>, active: TaskScope): TabItem<TaskScope>[] {
    return scopes
        .filter((s) => s.key !== 'drafts' || counts.drafts > 0 || active === 'drafts')
        .map((s) => ({ key: s.key, label: s.label, count: s.showCount && counts[s.key] > 0 ? counts[s.key] : undefined }));
}

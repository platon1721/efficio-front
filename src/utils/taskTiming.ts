import type { Task } from '../types/api';

export type DueTone = 'late' | 'soon' | 'normal' | 'waiting' | 'done' | 'none';

export interface DueInfo {
    /** Short, glanceable: "4 h", "2 days", "Done". */
    value: string;
    /** What the value means: "left", "late", "until start". */
    caption: string;
    tone: DueTone;
}

/** "45 min", "4 h", "3 days" — rounded down, never "0 days". */
export function humanSpan(ms: number): string {
    const min = Math.max(1, Math.floor(Math.abs(ms) / 60_000));
    if (min < 60) return `${min} min`;
    const h = Math.floor(min / 60);
    if (h < 48) return `${h} h`;
    const d = Math.floor(h / 24);
    return `${d} days`;
}

/** Where a task stands against the clock, for the right side of a card. */
export function dueInfo(t: Task, now = Date.now()): DueInfo {
    if (t.status === 'Completed') return { value: 'Done', caption: t.completedAt ? humanSpan(now - new Date(t.completedAt).getTime()) + ' ago' : '', tone: 'done' };
    if (t.status === 'Cancelled') return { value: '—', caption: 'cancelled', tone: 'done' };
    if (t.displayStatus === 'Scheduled' && t.startAt) {
        return { value: humanSpan(new Date(t.startAt).getTime() - now), caption: 'until start', tone: 'waiting' };
    }
    if (!t.deadline) return { value: '—', caption: 'no deadline', tone: 'none' };
    const left = new Date(t.deadline).getTime() - now;
    if (t.isOverdue || left < 0) return { value: humanSpan(left), caption: 'late', tone: 'late' };
    return { value: humanSpan(left), caption: 'left', tone: left <= 24 * 3_600_000 ? 'soon' : 'normal' };
}

export const dueToneClass: Record<DueTone, string> = {
    late: 'text-red-600',
    soon: 'text-amber-600',
    normal: 'text-gray-900',
    waiting: 'text-slate-500',
    done: 'text-gray-400',
    none: 'text-gray-300',
};

/** Due before the end of today (local time) and not finished. */
export function isDueToday(t: Task, now = new Date()): boolean {
    if (!t.deadline || t.status === 'Completed' || t.status === 'Cancelled' || t.isOverdue) return false;
    const end = new Date(now); end.setHours(23, 59, 59, 999);
    return new Date(t.deadline) <= end;
}

/** "45 minutes", "1 hour", "16 hours", "3 days": for sentences. */
export function spanWords(ms: number): string {
    const min = Math.max(1, Math.floor(Math.abs(ms) / 60_000));
    const plural = (n: number, unit: string) => `${n} ${unit}${n === 1 ? '' : 's'}`;
    if (min < 60) return plural(min, 'minute');
    const h = Math.floor(min / 60);
    if (h < 48) return plural(h, 'hour');
    return plural(Math.floor(h / 24), 'day');
}

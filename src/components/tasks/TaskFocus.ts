import { AlertTriangle, Clock, Eye, Hand } from 'lucide-react';
import type { Task } from '../../types/api';
import type { StatTileItem } from '../ui';
import { isDueToday } from '../../utils/taskTiming';
import type { TaskScope, TaskStateFilter } from './TaskFilterTabs';

/** The four "needs attention" counts at the top of the Tasks page. */
export function taskFocusTiles(tasks: Task[], userId: string | undefined, pick: (s: TaskScope, st: TaskStateFilter) => void): StatTileItem[] {
    const open = tasks.filter((t) => t.status !== 'Completed' && t.status !== 'Cancelled' && t.status !== 'Draft');
    const reviewable = [...open, ...open.flatMap((t) => t.subTasks)]
        .filter((t) => t.status === 'WaitingForReview' && t.reviewer?.userId === userId);
    return [
        { key: 'late', label: 'Overdue', count: open.filter((t) => t.isOverdue).length, icon: AlertTriangle, tone: 'red', onClick: () => pick('all', 'overdue') },
        { key: 'today', label: 'Due today', count: open.filter((t) => isDueToday(t)).length, icon: Clock, tone: 'emerald', onClick: () => pick('all', 'today') },
        { key: 'review', label: 'Waiting for review', count: reviewable.length, icon: Eye, tone: 'amber', onClick: () => pick('review', 'WaitingForReview') },
        { key: 'pool', label: 'Free to claim', count: open.filter((t) => t.isInPool || t.subTasks.some((s) => s.isInPool)).length, icon: Hand, tone: 'emerald', onClick: () => pick('pool', 'open') },
    ];
}

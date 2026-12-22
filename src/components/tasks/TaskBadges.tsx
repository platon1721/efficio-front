import { Calendar, AlertTriangle } from 'lucide-react';
import type { TaskDisplayStatus, TaskPriority } from '../../types/api';
import { taskStatusConfig, priorityConfig } from './taskStatusConfig';
import { formatDateTime } from '../../utils/dateTime';
import { StatusPill } from '../ui';

export function TaskStatusBadge({ status }: { status: TaskDisplayStatus }) {
    return <StatusPill style={taskStatusConfig[status]} />;
}

export function PriorityBadge({ priority }: { priority: TaskPriority }) {
    const cfg = priorityConfig[priority];
    return (
        <span className={`inline-flex items-center gap-1 rounded-md px-2 py-0.5 text-xs font-medium ${cfg.bg} ${cfg.text}`}>
            <span className={`h-1.5 w-1.5 rounded-full ${cfg.dot}`} />
            {cfg.label}
        </span>
    );
}

/**
 * Deadline chip. Red when the server says the task is overdue, amber when due
 * within 24 hours, grey otherwise or when the task is finished.
 */
export function DeadlineChip({ deadline, overdue, muted }: { deadline?: string; overdue?: boolean; muted?: boolean }) {
    if (!deadline) return null;
    const hoursLeft = (new Date(deadline).getTime() - Date.now()) / 3_600_000;
    const soon = !muted && !overdue && hoursLeft >= 0 && hoursLeft <= 24;
    const tone = overdue && !muted
        ? 'bg-red-50 text-red-700'
        : soon ? 'bg-amber-50 text-amber-700' : 'bg-gray-100 text-gray-600';

    return (
        <span className={`inline-flex items-center gap-1 whitespace-nowrap rounded-md px-2 py-0.5 text-xs font-medium ${tone}`}>
            {overdue && !muted ? <AlertTriangle className="h-3 w-3" /> : <Calendar className="h-3 w-3" />}
            {formatDateTime(deadline)}
            {overdue && !muted && ' · overdue'}
        </span>
    );
}

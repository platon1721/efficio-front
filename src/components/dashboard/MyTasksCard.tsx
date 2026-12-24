import { ClipboardList } from 'lucide-react';
import type { Task } from '../../types/api';
import { taskStatusConfig } from '../tasks/taskStatusConfig';
import { PriorityBadge } from '../tasks/TaskBadges';
import { compareTasks } from '../tasks/TaskFilterTabs';
import { dueInfo, dueToneClass } from '../../utils/taskTiming';
import { DashCard, DashRow, DashEmpty } from './DashCard';

/** Every open task and subtask the user works on, most urgent first. */
export function myOpenWork(tasks: Task[], userId?: string): Task[] {
    const all = tasks.flatMap((t) => [t, ...t.subTasks]);
    return all
        .filter((t) => !t.isContainer && t.status !== 'Completed' && t.status !== 'Cancelled' && t.status !== 'Draft')
        .filter((t) => t.assignees.some((a) => a.userId === userId))
        .sort(compareTasks('deadline'));
}

export function MyTasksCard({ tasks, userId, loading, className }: { tasks: Task[]; userId?: string; loading?: boolean; className?: string }) {
    const mine = myOpenWork(tasks, userId);
    return (
        <DashCard icon={ClipboardList} iconClass="bg-emerald-50 text-emerald-700" title="My tasks" count={mine.length} viewAll="/tasks?scope=mine&state=open" className={className}>
            {loading ? <DashEmpty>Loading…</DashEmpty> : mine.length === 0 ? (
                <DashEmpty>Nothing assigned to you right now.</DashEmpty>
            ) : (
                <div className="-mx-2.5 space-y-0.5">
                    {mine.slice(0, 6).map((t) => <TaskRow key={t.id} task={t} />)}
                </div>
            )}
        </DashCard>
    );
}

export function TaskRow({ task }: { task: Task }) {
    const cfg = taskStatusConfig[task.displayStatus];
    const Icon = cfg.icon;
    const due = dueInfo(task);
    return (
        <DashRow to={`/tasks?open=${task.id}`}>
            <span className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg ${cfg.bg}`}>
                <Icon className={`h-4 w-4 ${cfg.iconColor}`} />
            </span>
            <span className="min-w-0 flex-1">
                <span className="block truncate text-sm font-medium text-gray-900">{task.title}</span>
                <span className="block truncate text-xs text-gray-500">
                    {task.parentTitle ? `${task.parentTitle} · ` : ''}{cfg.label}{task.departmentName ? ` · ${task.departmentName}` : ''}
                </span>
            </span>
            {task.priority === 'High' && <PriorityBadge priority="High" />}
            <span className="w-16 shrink-0 text-right">
                <span className={`block text-sm font-semibold tabular-nums ${dueToneClass[due.tone]}`}>{due.value}</span>
                <span className={`block text-[11px] ${due.tone === 'late' ? 'font-semibold text-red-600' : 'text-gray-400'}`}>{due.caption}</span>
            </span>
        </DashRow>
    );
}

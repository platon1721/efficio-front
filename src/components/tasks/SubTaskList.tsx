import { useState } from 'react';
import { Plus, ChevronRight } from 'lucide-react';
import type { Task } from '../../types/api';
import { taskStatusConfig } from './taskStatusConfig';
import { TaskStatusBadge } from './TaskBadges';
import { AvatarStack } from '../ui';
import { dueInfo, dueToneClass } from '../../utils/taskTiming';

/**
 * Subtasks of a task. Each row opens that subtask (its own detail, with its own
 * submit/review); the parent completes once every live subtask is completed.
 */
export function SubTaskList({
    subTasks, completedCount, liveCount, canAdd, onAdd, onOpen,
}: {
    subTasks: Task[];
    completedCount: number;
    liveCount: number;
    canAdd: boolean;
    onAdd: () => void;
    onOpen: (id: string) => void;
}) {
    const [order, setOrder] = useState<'added' | 'deadline' | 'priority'>('added');
    if (subTasks.length === 0 && !canAdd) return null;
    const rank = { High: 0, Medium: 1, Low: 2 } as const;
    const time = (iso?: string) => (iso ? new Date(iso).getTime() : Infinity);
    const shown = order === 'priority'
        ? [...subTasks].sort((a, b) => rank[a.priority] - rank[b.priority] || time(a.deadline) - time(b.deadline))
        : order === 'deadline'
            ? [...subTasks].sort((a, b) => time(a.deadline) - time(b.deadline))
            : subTasks;

    return (
        <div className="border-t border-gray-100 pt-4">
            <div className="mb-3 flex items-center justify-between">
                <h4 className="flex items-center gap-2 text-sm font-semibold text-gray-900">
                    Subtasks
                    {liveCount > 0 && (
                        <span className="rounded-full bg-indigo-50 px-2 py-0.5 text-xs font-semibold text-indigo-700">
                            {completedCount}/{liveCount}
                        </span>
                    )}
                </h4>
                <div className="flex items-center gap-2">
                {subTasks.length > 1 && (
                    <select
                        value={order}
                        onChange={(e) => setOrder(e.target.value as 'added' | 'deadline' | 'priority')}
                        aria-label="Order subtasks"
                        className="rounded-md border border-gray-200 bg-white px-2 py-1 text-xs text-gray-600 focus:border-emerald-400 focus:outline-none"
                    >
                        <option value="added">In added order</option>
                        <option value="deadline">By deadline</option>
                        <option value="priority">By priority</option>
                    </select>
                )}
                {canAdd && (
                    <button
                        onClick={onAdd}
                        className="inline-flex items-center gap-1 rounded-md border border-gray-300 px-2 py-1 text-xs font-medium text-gray-600 hover:bg-gray-50"
                    >
                        <Plus className="h-3.5 w-3.5" /> Add subtask
                    </button>
                )}
                </div>
            </div>

            {liveCount > 0 && (
                <div className="mb-3 h-1.5 overflow-hidden rounded-full bg-gray-100">
                    <div className="h-full rounded-full bg-emerald-500 transition-all" style={{ width: `${(completedCount / liveCount) * 100}%` }} />
                </div>
            )}

            {subTasks.length > 0 ? (
                <div className="space-y-2">
                    {shown.map((s) => {
                        const cfg = taskStatusConfig[s.displayStatus];
                        const Icon = cfg.icon;
                        const finished = s.status === 'Completed' || s.status === 'Cancelled';
                        const people = s.isInPool
                            ? 'Free to claim'
                            : s.assignees.map((a) => a.name ?? 'Unknown').join(', ') || 'Unassigned';
                        return (
                            <button
                                key={s.id}
                                onClick={() => onOpen(s.id)}
                                className="flex w-full items-center gap-3 rounded-xl border border-gray-200 px-3 py-2.5 text-left transition hover:border-gray-300 hover:bg-gray-50"
                            >
                                <Icon className={`h-4 w-4 shrink-0 ${cfg.iconColor}`} />
                                <div className="min-w-0 flex-1">
                                    <p className={`truncate text-sm ${finished ? 'text-gray-400 line-through' : 'text-gray-800'}`}>{s.title}</p>
                                    <div className="mt-0.5 flex flex-wrap items-center gap-1.5 text-xs text-gray-500">
                                        {!s.isInPool && s.assignees.length > 0 && <AvatarStack people={s.assignees.map((a) => ({ id: a.userId, name: a.name }))} max={2} />}
                                        <span className={s.isInPool ? 'font-medium text-blue-600' : ''}>{people}</span>
                                        {s.reviewer && <span>· review: {s.reviewer.name}</span>}
                                    </div>
                                </div>
                                <TaskStatusBadge status={s.displayStatus} />
                                <SubDue task={s} />
                                <ChevronRight className="h-4 w-4 text-gray-300" />
                            </button>
                        );
                    })}
                </div>
            ) : (
                <p className="text-sm text-gray-400">No subtasks. Split the work if different people do different parts.</p>
            )}
        </div>
    );
}

/** Time left on one subtask, small, for the list. */
function SubDue({ task }: { task: Task }) {
    const due = dueInfo(task);
    if (due.tone === 'none') return null;
    return (
        <span className="w-14 shrink-0 text-right text-xs leading-tight">
            <span className={`block font-semibold tabular-nums ${dueToneClass[due.tone]}`}>{due.value}</span>
            <span className={due.tone === 'late' ? 'text-red-600' : 'text-gray-400'}>{due.caption}</span>
        </span>
    );
}

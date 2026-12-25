import { Hand, ShieldCheck, Building2, Repeat } from 'lucide-react';
import { describeRecurrence } from './recurrence';
import type { Task } from '../../types/api';
import { ListCard, AsideValue, AvatarStack, Chip } from '../ui';
import { taskStatusConfig } from './taskStatusConfig';
import { PriorityBadge } from './TaskBadges';
import { dueInfo, dueToneClass } from '../../utils/taskTiming';
import { formatDateTime } from '../../utils/dateTime';
import { timeAgo } from '../../utils/timeAgo';

/** A task in the list: the shared ListCard with people as chips and time left on the right. */
export function TaskCard({ task, onOpen, showDepartment }: { task: Task; onOpen: () => void; showDepartment?: boolean }) {
    const finished = task.status === 'Completed' || task.status === 'Cancelled';
    if (task.status === 'Draft') return <DraftCard task={task} onOpen={onOpen} />;
    const due = dueInfo(task);
    const names = task.assignees.map((a) => a.name ?? 'Unknown');

    return (
        <ListCard
            status={taskStatusConfig[task.displayStatus]}
            title={task.title}
            titleAddon={!finished && task.priority !== 'Medium' ? <PriorityBadge priority={task.priority} /> : undefined}
            subtitle={task.description}
            finished={finished}
            alert={task.isOverdue}
            onOpen={onOpen}
            meta={
                <>
                    {task.isInPool ? (
                        <Chip icon={Hand} tone="blue">Free to claim</Chip>
                    ) : names.length > 0 ? (
                        <span className="inline-flex min-w-0 items-center gap-1.5">
                            <AvatarStack people={task.assignees.map((a) => ({ id: a.userId, name: a.name }))} />
                            <span className="truncate text-gray-700">
                                {names.length <= 2 ? names.join(', ') : `${names[0]} and ${names.length - 1} others`}
                            </span>
                        </span>
                    ) : (
                        <span className="text-gray-400">No one assigned</span>
                    )}
                    {task.reviewer && <Chip icon={ShieldCheck} tone="violet">{task.reviewer.name ?? 'Reviewer'}</Chip>}
                    {task.isRecurring && (
                        <Chip icon={Repeat} tone="brand" title={task.recurrence ? describeRecurrence(task.recurrence, { withEnd: true }) : undefined}>
                            {task.recurrence ? describeRecurrence(task.recurrence) : 'Repeats'}
                        </Chip>
                    )}
                    {showDepartment && task.departmentName && <Chip icon={Building2} tone="blue">{task.departmentName}</Chip>}
                    {task.subTaskCount > 0 && (
                        <span className="inline-flex items-center gap-1.5">
                            <span className="h-1.5 w-16 overflow-hidden rounded-full bg-gray-100">
                                <span className="block h-full rounded-full bg-emerald-500" style={{ width: `${(task.subTaskCompletedCount / task.subTaskCount) * 100}%` }} />
                            </span>
                            {task.subTaskCompletedCount}/{task.subTaskCount} subtasks
                        </span>
                    )}
                </>
            }
            aside={
                <span className="contents" title={task.deadline ? `Deadline ${formatDateTime(task.deadline)}` : undefined}>
                    <AsideValue
                        value={due.value}
                        caption={due.caption}
                        valueClass={dueToneClass[due.tone]}
                        captionClass={due.tone === 'late' ? 'font-semibold text-red-600' : 'text-gray-400'}
                    />
                </span>
            }
        />
    );
}

/** A draft in the Drafts tab: what it holds, and when it was last saved. */
function DraftCard({ task, onOpen }: { task: Task; onOpen: () => void }) {
    const subs = task.subTasks.length;
    return (
        <ListCard
            status={taskStatusConfig.Draft}
            title={task.title || 'Untitled task'}
            subtitle={`${subs > 0 ? `${subs} subtask${subs === 1 ? '' : 's'} · ` : ''}${task.recurrence ? `${describeRecurrence(task.recurrence)} · ` : ''}Not published`}
            onOpen={onOpen}
            meta={task.departmentName ? <Chip icon={Building2} tone="blue">{task.departmentName}</Chip> : undefined}
            aside={<AsideValue value="Draft" caption={`saved ${timeAgo(task.updatedAt ?? task.createdAt)}`} valueClass="text-stone-500" />}
        />
    );
}

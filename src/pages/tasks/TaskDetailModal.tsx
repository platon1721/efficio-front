import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import {
    X, Trash2, Pencil, Hand, Send, CheckCircle2, RotateCcw, Ban, Undo2, ChevronLeft,
    Calendar, CalendarClock, Building2, ShieldCheck, Flag, Clock,
} from 'lucide-react';
import { toast } from 'sonner';
import { tasksApi } from '../../api/tasks';
import { getApiError } from '../../api/client';
import type { Task } from '../../types/api';
import { PriorityBadge } from '../../components/tasks/TaskBadges';
import {
    DetailModal, IconButton, ActionButton, InfoRow, InfoList, SideHeading, Avatar, StatusPill, Chip,
} from '../../components/ui';
import { dueInfo, dueToneClass } from '../../utils/taskTiming';
import { taskStatusConfig } from '../../components/tasks/taskStatusConfig';
import { SubTaskList } from '../../components/tasks/SubTaskList';
import { SubmissionHistory } from '../../components/tasks/SubmissionHistory';
import { TaskTextDialog } from '../../components/tasks/TaskTextDialog';
import { TaskFormModal, type TaskFormMode } from './TaskFormModal';
import { formatDateTime } from '../../utils/dateTime';

type Dialog = 'submit' | 'approve' | 'reject' | null;

/**
 * Task detail in the shared DetailModal. The buttons come from the server's
 * can* flags, so they match what the API allows. Subtasks and the parent open in place.
 */
export function TaskDetailModal({
    tenantId, taskId, onNavigate, onClose, onChanged,
}: {
    tenantId: string;
    taskId: string;
    onNavigate: (id: string) => void;
    onClose: () => void;
    onChanged: () => void;
}) {
    const queryClient = useQueryClient();
    const [dialog, setDialog] = useState<Dialog>(null);
    const [form, setForm] = useState<TaskFormMode | null>(null);

    const { data: t, isLoading, isError } = useQuery({
        queryKey: ['task', tenantId, taskId],
        queryFn: () => tasksApi.getById(tenantId, taskId),
    });

    const refresh = () => {
        queryClient.invalidateQueries({ queryKey: ['task', tenantId] });
        onChanged();
    };

    const act = useMutation({
        mutationFn: (run: () => Promise<unknown>) => run(),
        onSuccess: () => { setDialog(null); refresh(); },
        onError: (e) => toast.error(getApiError(e).detail ?? 'Action failed'),
    });

    const run = (fn: () => Promise<unknown>, message: string) =>
        act.mutate(async () => { await fn(); toast.success(message); });

    const remove = async (task: Task) => {
        if (!confirm(`Delete "${task.title}" permanently? This cannot be undone.`)) return;
        try {
            await tasksApi.remove(tenantId, task.id);
        } catch (e) {
            const err = getApiError(e);
            if (err.status !== 409) { toast.error(err.detail ?? 'Could not delete'); return; }
            // Last subtask: the server asks to confirm that the parent goes too.
            if (!confirm(`${err.detail}\n\nDelete both?`)) return;
            try {
                await tasksApi.remove(tenantId, task.id, true);
            } catch (e2) {
                toast.error(getApiError(e2).detail ?? 'Could not delete');
                return;
            }
        }
        toast.success('Task deleted');
        onChanged();
        onClose();
    };

    const cfg = t ? taskStatusConfig[t.displayStatus] : null;

    return (
        <DetailModal
            onClose={onClose}
            above={t?.parentTaskId && (
                <button onClick={() => onNavigate(t.parentTaskId!)} className="mb-1 inline-flex items-center gap-1 text-xs text-gray-500 hover:text-gray-800">
                    <ChevronLeft className="h-3.5 w-3.5" /> {t.parentTitle ?? 'Parent task'}
                </button>
            )}
            badges={cfg && (
                <>
                    <StatusPill style={cfg} />
                    {t?.isOverdue && <Chip tone="red">Overdue</Chip>}
                </>
            )}
            title={t?.title ?? 'Task'}
            actions={
                <>
                    {t?.canEdit && <IconButton title="Edit" onClick={() => setForm({ kind: 'edit', task: t })}><Pencil className="h-4 w-4" /></IconButton>}
                    {t?.canDelete && <IconButton title="Delete" danger onClick={() => remove(t)}><Trash2 className="h-4 w-4" /></IconButton>}
                    <IconButton title="Close" onClick={onClose}><X className="h-4 w-4" /></IconButton>
                </>
            }
            loading={isLoading}
            missing={(isError || !t) && 'This task no longer exists.'}
            sideClass={cfg?.bg}
            main={t && (
                <>
                    {t.description
                        ? <p className="whitespace-pre-wrap text-sm text-gray-700">{t.description}</p>
                        : <p className="text-sm text-gray-400">No description.</p>}

                    {t.status === 'Rejected' && t.lastRejectionReason && (
                        <div className="rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-sm">
                            <p className="font-semibold text-rose-700">Sent back</p>
                            <p className="mt-0.5 whitespace-pre-wrap text-rose-800">{t.lastRejectionReason}</p>
                        </div>
                    )}

                    {t.displayStatus === 'Scheduled' && (
                        <p className="flex items-center gap-2 rounded-xl bg-slate-50 px-3.5 py-2.5 text-sm text-slate-600">
                            <CalendarClock className="h-4 w-4" /> Starts {formatDateTime(t.startAt)}. It can be worked on from then.
                        </p>
                    )}

                    <div className="flex flex-wrap gap-2">
                        {t.canClaim && <ActionButton icon={Hand} label="Claim task" tone="blue" onClick={() => run(() => tasksApi.claim(tenantId, t.id), 'Task claimed')} />}
                        {t.canSubmit && <ActionButton icon={Send} label={t.reviewer ? 'Submit for review' : 'Mark as done'} tone="emerald" onClick={() => setDialog('submit')} />}
                        {t.canReview && <ActionButton icon={CheckCircle2} label="Approve" tone="violet" onClick={() => setDialog('approve')} />}
                        {t.canReview && <ActionButton icon={RotateCcw} label="Send back" tone="rose" onClick={() => setDialog('reject')} />}
                        {t.canCancel && <ActionButton icon={Ban} label="Cancel task" tone="outline" onClick={() => confirm('Cancel this task? It can be restored later.') && run(() => tasksApi.cancel(tenantId, t.id), 'Task cancelled')} />}
                        {t.canRestore && <ActionButton icon={Undo2} label="Restore" tone="outline" onClick={() => run(() => tasksApi.restore(tenantId, t.id), 'Task restored')} />}
                    </div>

                    {!t.parentTaskId && (
                        <SubTaskList
                            subTasks={t.subTasks}
                            completedCount={t.subTaskCompletedCount}
                            liveCount={t.subTaskCount}
                            canAdd={t.canAddSubTask}
                            onAdd={() => setForm({ kind: 'create', parent: t })}
                            onOpen={onNavigate}
                        />
                    )}

                    <SubmissionHistory submissions={t.submissions} />
                </>
            )}
            side={t && (
                <>
                    <DueBox task={t} />

                    <InfoList>
                        <InfoRow icon={CalendarClock} label="Starts">{formatDateTime(t.startAt)}</InfoRow>
                        <InfoRow icon={Calendar} label="Deadline">{formatDateTime(t.deadline)}</InfoRow>
                        <InfoRow icon={Flag} label="Priority"><PriorityBadge priority={t.priority} /></InfoRow>
                        <InfoRow icon={Building2} label="Department">{t.departmentName ?? '—'}</InfoRow>
                    </InfoList>

                    <div>
                        <SideHeading>{t.isContainer ? 'People (via subtasks)' : 'Assignees'}</SideHeading>
                        {t.isInPool ? (
                            <p className="flex items-center gap-2 rounded-lg bg-white/70 px-3 py-2 text-blue-700">
                                <Hand className="h-4 w-4" /> Free to claim — anyone in {t.departmentName ?? 'the department'}
                            </p>
                        ) : t.assignees.length > 0 ? (
                            <ul className="space-y-1.5">
                                {t.assignees.map((a) => (
                                    <li key={a.userId} className="flex items-center gap-2">
                                        <Avatar person={{ id: a.userId, name: a.name }} />
                                        <span className="font-medium text-gray-900">{a.name ?? 'Unknown'}</span>
                                        {a.source === 'Claimed' && <span className="text-xs text-gray-400">claimed</span>}
                                    </li>
                                ))}
                            </ul>
                        ) : <p className="text-gray-400">No one assigned</p>}
                    </div>

                    <div className="border-t border-black/5 pt-4">
                        <InfoList>
                            <InfoRow icon={ShieldCheck} label="Reviewer">{t.reviewer?.name ?? <span className="font-normal text-gray-400">None</span>}</InfoRow>
                            <InfoRow icon={Pencil} label="Created by">{t.authorName ?? '—'}</InfoRow>
                            <InfoRow icon={Clock} label="Created">{formatDateTime(t.createdAt)}</InfoRow>
                            {t.completedAt && (
                                <InfoRow icon={CheckCircle2} label="Completed">
                                    {formatDateTime(t.completedAt)}
                                    {t.completedByName && <span className="block text-xs font-normal text-gray-500">by {t.completedByName}</span>}
                                </InfoRow>
                            )}
                        </InfoList>
                    </div>
                </>
            )}
        >
            {t && dialog === 'submit' && (
                <TaskTextDialog
                    title={t.reviewer ? 'Submit for review' : 'Mark as done'}
                    description={t.reviewer ? `${t.reviewer.name ?? 'The reviewer'} will check the result.` : 'This completes the task.'}
                    label="Notes"
                    placeholder="What was done, anything the reviewer should know…"
                    confirmLabel={t.reviewer ? 'Submit' : 'Complete'}
                    busy={act.isPending}
                    onConfirm={(notes) => run(() => tasksApi.submit(tenantId, t.id, notes || undefined), t.reviewer ? 'Submitted for review' : 'Task completed')}
                    onClose={() => setDialog(null)}
                />
            )}
            {t && dialog === 'approve' && (
                <TaskTextDialog
                    title="Approve result"
                    label="Comment"
                    confirmLabel="Approve"
                    tone="violet"
                    busy={act.isPending}
                    onConfirm={(comment) => run(() => tasksApi.approve(tenantId, t.id, comment || undefined), 'Result approved')}
                    onClose={() => setDialog(null)}
                />
            )}
            {t && dialog === 'reject' && (
                <TaskTextDialog
                    title="Send back"
                    description="The assignees will see your reason and can submit again."
                    label="Reason"
                    confirmLabel="Send back"
                    tone="rose"
                    required
                    busy={act.isPending}
                    onConfirm={(reason) => run(() => tasksApi.reject(tenantId, t.id, reason), 'Sent back')}
                    onClose={() => setDialog(null)}
                />
            )}
            {form && (
                <TaskFormModal
                    tenantId={tenantId}
                    mode={form}
                    onClose={() => setForm(null)}
                    onSaved={() => { setForm(null); refresh(); }}
                />
            )}
        </DetailModal>
    );
}

/** The clock, big: time left, time late, or time until start. */
function DueBox({ task }: { task: Task }) {
    const due = dueInfo(task);
    const ring = due.tone === 'late' ? 'ring-red-200' : due.tone === 'soon' ? 'ring-amber-200' : 'ring-black/5';
    return (
        <div className={`rounded-xl bg-white px-4 py-3 ring-1 ${ring}`}>
            <div className="flex items-baseline gap-1.5">
                <span className={`text-2xl font-bold tabular-nums ${dueToneClass[due.tone]}`}>{due.value}</span>
                <span className={`text-sm ${due.tone === 'late' ? 'font-semibold text-red-600' : 'text-gray-500'}`}>{due.caption}</span>
            </div>
        </div>
    );
}

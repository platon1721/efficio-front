import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import {
    X, Trash2, Pencil, Hand, Send, CheckCircle2, RotateCcw, Ban, Undo2, ChevronLeft,
    Calendar, CalendarClock, Building2, ShieldCheck, Flag, Clock, CalendarPlus, MessageSquare,
    AlertTriangle, Repeat,
} from 'lucide-react';
import { toast } from 'sonner';
import { tasksApi } from '../../api/tasks';
import { getApiError } from '../../api/client';
import type { RepeatScope, Task, TaskDeadlineChange, TaskExtensionRequest } from '../../types/api';
import { RepeatScopeDialog } from '../../components/tasks/RepeatScopeDialog';
import { RecurrenceDialog } from '../../components/tasks/RecurrenceDialog';
import { cleanRecurrence, describeRecurrence } from '../../components/tasks/recurrence';
import { useAuth } from '../../auth/AuthProvider';
import { timeAgo } from '../../utils/timeAgo';
import { DeadlineDialog } from '../../components/tasks/DeadlineDialog';
import { PriorityBadge } from '../../components/tasks/TaskBadges';
import {
    DetailModal, DetailSection, IconButton, ActionButton, InfoRow, InfoList, SideHeading, Avatar, StatusPill, Chip,
    Discussion,
} from '../../components/ui';
import { dueInfo, dueToneClass, spanWords } from '../../utils/taskTiming';
import { taskStatusConfig } from '../../components/tasks/taskStatusConfig';
import { SubTaskList } from '../../components/tasks/SubTaskList';
import { SubmissionHistory } from '../../components/tasks/SubmissionHistory';
import { TaskTextDialog } from '../../components/tasks/TaskTextDialog';
import { TaskFormModal, type TaskFormMode } from './TaskFormModal';
import { formatDateTime } from '../../utils/dateTime';

type Dialog = 'submit' | 'approve' | 'reject' | 'deadline' | 'askTime' | 'approveOther' | 'decline' | 'deleteScope' | 'cancelScope' | 'repeat' | null;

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

    const { user } = useAuth();

    const { data: t, isLoading, isError } = useQuery({
        queryKey: ['task', tenantId, taskId],
        queryFn: () => tasksApi.getById(tenantId, taskId),
    });

    const commentsKey = ['task-comments', tenantId, taskId];
    const { data: comments = [] } = useQuery({
        queryKey: commentsKey,
        queryFn: () => tasksApi.getComments(tenantId, taskId),
    });
    const talk = useMutation({
        mutationFn: (run: () => Promise<unknown>) => run(),
        onSuccess: () => queryClient.invalidateQueries({ queryKey: commentsKey }),
        onError: (e) => {
            toast.error(getApiError(e).detail ?? 'Could not save the comment');
            queryClient.invalidateQueries({ queryKey: commentsKey });
        },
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

    const remove = async (task: Task, scope?: RepeatScope) => {
        // A repeat asks how far the delete reaches; that choice is the confirmation.
        if (task.isRecurring && !scope) { setDialog('deleteScope'); return; }
        if (!scope && !confirm(`Delete "${task.title}" permanently? This cannot be undone.`)) return;
        setDialog(null);
        try {
            await tasksApi.remove(tenantId, task.id, false, scope);
        } catch (e) {
            const err = getApiError(e);
            if (err.status !== 409) { toast.error(err.detail ?? 'Could not delete'); return; }
            // Last subtask: the server asks to confirm that the parent goes too.
            if (!confirm(`${err.detail}\n\nDelete both?`)) return;
            try {
                await tasksApi.remove(tenantId, task.id, true, scope);
            } catch (e2) {
                toast.error(getApiError(e2).detail ?? 'Could not delete');
                return;
            }
        }
        toast.success(scope === 'following' ? (task.parentTaskId ? 'Subtask deleted here and in later repeats' : 'This and later repeats deleted') : 'Task deleted');
        onChanged();
        onClose();
    };

    const cfg = t ? taskStatusConfig[t.displayStatus] : null;
    const isMine = !!t && !!user && t.assignees.some((a) => a.userId === user.id);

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
                    {t?.isRecurring && <Chip icon={Repeat} tone="brand">{t.recurrence ? describeRecurrence(t.recurrence) : 'Repeating'}</Chip>}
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
                    {t.relatedFeedbackId && (
                        <Link
                            to={`/feedback?open=${t.relatedFeedbackId}`}
                            className="inline-flex max-w-full items-center gap-1.5 rounded-lg bg-indigo-50 px-2.5 py-1 text-xs font-medium text-indigo-700 hover:bg-indigo-100"
                        >
                            <MessageSquare className="h-3.5 w-3.5 shrink-0" />
                            <span className="truncate">From feedback: {t.relatedFeedbackTitle ?? 'open feedback'}</span>
                        </Link>
                    )}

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

                    {t.isOverdue && (
                        <OverdueBanner
                            task={t}
                            isMine={isMine}
                            onRequest={() => setDialog('askTime')}
                            onReopen={() => setDialog('deadline')}
                        />
                    )}

                    {t.pendingExtension && (
                        <PendingExtensionCard
                            request={t.pendingExtension}
                            currentDeadline={t.deadline}
                            ownerName={t.authorName}
                            canDecide={t.canDecideExtension}
                            busy={act.isPending}
                            onApprove={() => run(() => tasksApi.decideExtension(tenantId, t.id, true), t.isOverdue ? 'Task reopened' : 'Deadline extended')}
                            onApproveOther={() => setDialog('approveOther')}
                            onDecline={() => setDialog('decline')}
                        />
                    )}

                    <div className="flex flex-wrap gap-2">
                        {t.canClaim && <ActionButton icon={Hand} label="Claim task" tone="blue" onClick={() => run(() => tasksApi.claim(tenantId, t.id), 'Task claimed')} />}
                        {t.canSubmit && <ActionButton icon={Send} label={t.reviewer ? 'Submit for review' : 'Mark as done'} tone="emerald" onClick={() => setDialog('submit')} />}
                        {t.canReview && <ActionButton icon={CheckCircle2} label="Approve" tone="violet" onClick={() => setDialog('approve')} />}
                        {t.canReview && <ActionButton icon={RotateCcw} label="Send back" tone="rose" onClick={() => setDialog('reject')} />}
                        {t.canCancel && <ActionButton icon={Ban} label="Cancel task" tone="outline" onClick={() => (t.isRecurring
                            ? setDialog('cancelScope')
                            : confirm('Cancel this task? It can be restored later.') && run(() => tasksApi.cancel(tenantId, t.id), 'Task cancelled'))} />}
                        {/* When overdue, both live in the banner above. */}
                        {t.canRequestExtension && !t.isOverdue && <ActionButton icon={CalendarClock} label="Request more time" tone="outline" onClick={() => setDialog('askTime')} />}
                        {t.canChangeDeadline && !t.isOverdue && !t.pendingExtension && <ActionButton icon={CalendarPlus} label="Change deadline" tone="outline" onClick={() => setDialog('deadline')} />}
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

                    <DetailSection
                        divided
                        title={<>Comments <span className="rounded-full bg-gray-100 px-2 py-0.5 text-xs font-semibold text-gray-600">{comments.reduce((n, c) => n + 1 + (c.replies?.length ?? 0), 0)}</span></>}
                    >
                        <Discussion
                            comments={comments}
                            currentUserId={user?.id}
                            timeAgo={timeAgo}
                            allowReplies
                            questionLabel={isMine && t.authorId !== user?.id ? `Ask ${t.authorName?.split(' ')[0] ?? 'the owner'}` : undefined}
                            busy={talk.isPending}
                            onAdd={(body, o) => talk.mutate(() => tasksApi.addComment(tenantId, t.id, body, { isQuestion: o.isQuestion, parentCommentId: o.parentId }))}
                            onEdit={(id, body) => talk.mutate(() => tasksApi.editComment(tenantId, t.id, id, body))}
                            onDelete={(id) => talk.mutate(() => tasksApi.deleteComment(tenantId, t.id, id))}
                        />
                    </DetailSection>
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
                        {t.recurrence && (
                            <InfoRow icon={Repeat} label="Repeats">
                                <span className="block">{describeRecurrence(t.recurrence, { withEnd: true })}</span>
                                {!t.recurrence.isActive && <span className="block text-xs font-normal text-gray-500">No more repeats</span>}
                                {t.canDelete && (
                                    <button onClick={() => setDialog('repeat')} className="mt-0.5 text-xs font-medium text-brand-600 hover:text-brand-800">Change repeat</button>
                                )}
                            </InfoRow>
                        )}
                    </InfoList>

                    <div>
                        <SideHeading>{t.isContainer ? 'People (via subtasks)' : 'Assignees'}</SideHeading>
                        {t.isInPool ? (
                            <p className="flex items-center gap-2 rounded-lg bg-white/70 px-3 py-2 text-brand-700">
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

                    <DeadlineHistory changes={t.deadlineChanges} requests={t.extensionRequests} />
                </>
            )}
        >
            {t && dialog === 'deleteScope' && (
                <RepeatScopeDialog
                    title={t.parentTaskId ? 'Delete subtask' : 'Delete repeating task'}
                    action="Delete"
                    danger
                    followingText={t.parentTaskId
                        ? 'The subtask is removed from later repeats too. Completed and overdue ones stay as they are.'
                        : 'Later repeats are deleted too and no new ones are created. Completed ones stay.'}
                    onConfirm={(scope) => void remove(t, scope)}
                    onClose={() => setDialog(null)}
                />
            )}
            {t && dialog === 'cancelScope' && (
                <RepeatScopeDialog
                    title={t.parentTaskId ? 'Cancel subtask' : 'Cancel repeating task'}
                    action="Cancel task"
                    danger
                    busy={act.isPending}
                    followingText={t.parentTaskId
                        ? 'Later repeats no longer get this subtask. Completed and overdue ones stay as they are.'
                        : 'Later repeats are cancelled too and no new ones are created. Each can still be restored.'}
                    onConfirm={(scope) => run(() => tasksApi.cancel(tenantId, t.id, scope),
                        scope === 'following' ? 'This and later repeats cancelled' : 'Task cancelled')}
                    onClose={() => setDialog(null)}
                />
            )}
            {t && dialog === 'repeat' && t.recurrence && (
                <RecurrenceDialog
                    initial={cleanRecurrence(t.recurrence)}
                    busy={act.isPending}
                    onSave={(r) => run(() => tasksApi.changeRecurrence(tenantId, t.id, cleanRecurrence(r)), 'Repeat changed from this task on')}
                    onStop={() => confirm('Stop repeating after this task? Later repeats are removed; completed ones stay.')
                        && run(() => tasksApi.stopRecurrence(tenantId, t.id), 'No more repeats after this one')}
                    onClose={() => setDialog(null)}
                />
            )}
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
            {t && dialog === 'deadline' && (
                <DeadlineDialog
                    title={t.isOverdue ? 'Reopen with a new deadline' : 'Change deadline'}
                    description={t.parentTaskId
                        ? 'Only this subtask changes; the main task\'s dates follow its subtasks.'
                        : 'Everyone working on the task is told about the new deadline.'}
                    initial={t.deadline}
                    noteLabel="Reason"
                    notePlaceholder="Why the deadline changes"
                    confirmLabel={t.isOverdue ? 'Reopen' : 'Save deadline'}
                    busy={act.isPending}
                    onConfirm={(deadline, note) => run(() => tasksApi.changeDeadline(tenantId, t.id, deadline, note || undefined), t.isOverdue ? 'Task reopened' : 'Deadline changed')}
                    onClose={() => setDialog(null)}
                />
            )}
            {t && dialog === 'askTime' && (
                <DeadlineDialog
                    title="Request more time"
                    description={`${t.authorName ?? 'The task owner'} decides. ${t.isOverdue ? 'Until then the task stays overdue.' : 'The deadline stays as it is until then.'}`}
                    initial={t.isOverdue ? undefined : t.deadline}
                    minimum={t.isOverdue ? undefined : t.deadline}
                    noteLabel="Why do you need more time?"
                    noteRequired
                    confirmLabel="Send request"
                    busy={act.isPending}
                    onConfirm={(deadline, note) => run(() => tasksApi.requestExtension(tenantId, t.id, deadline, note), 'Request sent')}
                    onClose={() => setDialog(null)}
                />
            )}
            {t?.pendingExtension && dialog === 'approveOther' && (
                <DeadlineDialog
                    title="Approve with another deadline"
                    description={`${t.pendingExtension.requestedByName ?? 'The assignee'} asked for ${formatDateTime(t.pendingExtension.proposedDeadline)}.`}
                    initial={t.pendingExtension.proposedDeadline}
                    noteLabel="Comment"
                    confirmLabel="Approve"
                    busy={act.isPending}
                    onConfirm={(deadline, note) => run(() => tasksApi.decideExtension(tenantId, t.id, true, deadline, note || undefined), 'Deadline extended')}
                    onClose={() => setDialog(null)}
                />
            )}
            {t && dialog === 'decline' && (
                <TaskTextDialog
                    title="Reject the request"
                    description="The deadline stays as it is. The assignee sees your comment."
                    label="Comment"
                    confirmLabel="Reject"
                    tone="rose"
                    busy={act.isPending}
                    onConfirm={(comment) => run(() => tasksApi.decideExtension(tenantId, t.id, false, undefined, comment || undefined), 'Request rejected')}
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

/**
 * Shown while the deadline has passed. The assignee asks for more time and the
 * owner reopens right here, so nobody has to hunt for the button.
 */
function OverdueBanner({ task, isMine, onRequest, onReopen }: {
    task: Task;
    isMine: boolean;
    onRequest: () => void;
    onReopen: () => void;
}) {
    const late = task.deadline ? spanWords(Date.now() - new Date(task.deadline).getTime()) : null;
    const owner = task.authorName ?? 'the task owner';
    let text: string;
    if (task.isContainer) text = 'At least one subtask is past its deadline. Open it to reopen or extend it.';
    else if (task.canChangeDeadline) text = 'Set a new deadline to reopen the task. Everyone working on it is told.';
    else if (isMine && task.pendingExtension) text = `Your request for more time is waiting for ${owner}.`;
    else if (isMine && task.canRequestExtension) text = 'The deadline has passed. Request a new deadline to continue working on this task.';
    else if (isMine) text = `The deadline has passed, so the result can't be submitted. Ask ${owner} to reopen the task.`;
    else text = 'The deadline has passed.';

    return (
        <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3.5">
            <p className="flex items-center gap-2 font-semibold text-red-700">
                <AlertTriangle className="h-5 w-5 shrink-0" />
                {late ? `Deadline exceeded by ${late}` : 'Deadline exceeded'}
            </p>
            <p className="mt-1 pl-7 text-sm text-red-700/90">{text}</p>
            {(task.canChangeDeadline || (isMine && task.canRequestExtension)) && (
                <div className="mt-3 pl-7">
                    {task.canChangeDeadline ? (
                        <ActionButton icon={CalendarPlus} label="Reopen with new deadline" tone="emerald" onClick={onReopen} />
                    ) : (
                        <ActionButton icon={CalendarClock} label="Request more time" tone="outline" onClick={onRequest} />
                    )}
                </div>
            )}
        </div>
    );
}

/** The open request for more time: who asked, old vs new date, why; the owner answers here. */
function PendingExtensionCard({ request, currentDeadline, ownerName, canDecide, busy, onApprove, onApproveOther, onDecline }: {
    request: TaskExtensionRequest;
    currentDeadline?: string;
    ownerName?: string;
    canDecide: boolean;
    busy: boolean;
    onApprove: () => void;
    onApproveOther: () => void;
    onDecline: () => void;
}) {
    return (
        <div className="rounded-xl border border-amber-200 bg-white">
            <div className="flex items-center justify-between gap-3 px-4 pt-3.5">
                <p className="flex items-center gap-2 font-semibold text-gray-900">
                    <CalendarClock className="h-5 w-5 text-amber-600" /> Deadline extension request
                </p>
                <span className="rounded-full bg-amber-50 px-2.5 py-0.5 text-xs font-medium text-amber-700">Pending</span>
            </div>

            <div className="flex items-center gap-3 border-b border-gray-100 px-4 py-3">
                <Avatar person={{ id: request.requestedById, name: request.requestedByName }} size="md" />
                <div className="min-w-0">
                    <p className="text-sm font-semibold text-gray-900">{request.requestedByName ?? 'Assignee'}</p>
                    <p className="text-xs text-gray-500">Requested {timeAgo(request.requestedAt)}</p>
                </div>
            </div>

            <div className="grid grid-cols-2 gap-4 px-4 pt-3 text-sm">
                <div>
                    <p className="text-xs text-gray-500">Original deadline</p>
                    <p className="mt-0.5 font-medium text-red-600 line-through decoration-red-400">{formatDateTime(currentDeadline)}</p>
                </div>
                <div>
                    <p className="text-xs text-gray-500">Requested deadline</p>
                    <p className="mt-0.5 font-semibold text-gray-900">{formatDateTime(request.proposedDeadline)}</p>
                </div>
            </div>

            <div className="mx-4 mt-3 rounded-lg bg-gray-50 px-3 py-2.5 text-sm">
                <p className="text-xs text-gray-500">Reason</p>
                <p className="mt-0.5 whitespace-pre-wrap text-gray-800">{request.reason}</p>
            </div>

            {canDecide ? (
                <div className="flex flex-wrap justify-end gap-2 px-4 py-3.5">
                    <button
                        onClick={onDecline}
                        disabled={busy}
                        className="rounded-lg border border-red-300 px-3.5 py-2 text-sm font-medium text-red-600 transition hover:bg-red-50 disabled:opacity-50"
                    >
                        Reject
                    </button>
                    <ActionButton icon={CalendarPlus} label="Change deadline" tone="outline" disabled={busy} onClick={onApproveOther} />
                    <ActionButton icon={CheckCircle2} label="Approve request" tone="emerald" disabled={busy} onClick={onApprove} />
                </div>
            ) : (
                <p className="px-4 py-3 text-xs text-gray-500">Waiting for {ownerName ?? "the task owner"}'s answer.</p>
            )}
        </div>
    );
}

const changeLabel: Record<TaskDeadlineChange['kind'], string> = {
    Edited: 'changed',
    Extended: 'extended',
    RequestApproved: 'approved more time',
};

/** Deadline changes and declined requests, newest first. */
function DeadlineHistory({ changes = [], requests = [] }: { changes?: TaskDeadlineChange[]; requests?: TaskExtensionRequest[] }) {
    const declined = requests.filter((r) => r.status === 'Declined');
    if (changes.length === 0 && declined.length === 0) return null;
    const items = [
        ...changes.map((c) => ({
            key: c.id, at: c.changedAt,
            title: `${c.changedByName ?? 'Someone'} ${changeLabel[c.kind]}`,
            detail: `${c.oldDeadline ? formatDateTime(c.oldDeadline) : '—'} → ${formatDateTime(c.newDeadline)}`,
            note: c.reason, tone: 'bg-emerald-500',
        })),
        ...declined.map((r) => ({
            key: r.id, at: r.decidedAt ?? r.requestedAt,
            title: `${r.decidedByName ?? 'Owner'} declined more time`,
            detail: `${r.requestedByName ?? 'Assignee'} asked for ${formatDateTime(r.proposedDeadline)}`,
            note: r.decisionComment, tone: 'bg-gray-300',
        })),
    ].sort((a, b) => new Date(b.at).getTime() - new Date(a.at).getTime());

    return (
        <div className="border-t border-black/5 pt-4">
            <SideHeading>Deadline history</SideHeading>
            <ol className="space-y-3">
                {items.map((i) => (
                    <li key={i.key} className="flex gap-2.5 text-xs">
                        <span className={`mt-1.5 h-2 w-2 shrink-0 rounded-full ${i.tone}`} />
                        <div className="min-w-0">
                            <p className="text-gray-700"><span className="font-semibold">{i.title}</span> · {timeAgo(i.at)}</p>
                            <p className="text-gray-500">{i.detail}</p>
                            {i.note && <p className="mt-0.5 italic text-gray-500">“{i.note}”</p>}
                        </div>
                    </li>
                ))}
            </ol>
        </div>
    );
}

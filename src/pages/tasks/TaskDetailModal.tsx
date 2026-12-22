import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import {
    X, Trash2, Pencil, Hand, Send, CheckCircle2, RotateCcw, Ban, Undo2, ChevronLeft,
    Calendar, CalendarClock, Building2, ShieldCheck, Flag, Clock, CalendarPlus, Hourglass, MessageSquare,
    AlertTriangle,
} from 'lucide-react';
import { toast } from 'sonner';
import { tasksApi } from '../../api/tasks';
import { getApiError } from '../../api/client';
import type { Task, TaskDeadlineChange, TaskExtensionRequest } from '../../types/api';
import { useAuth } from '../../auth/AuthProvider';
import { timeAgo } from '../../utils/timeAgo';
import { DeadlineDialog } from '../../components/tasks/DeadlineDialog';
import { PriorityBadge } from '../../components/tasks/TaskBadges';
import {
    DetailModal, DetailSection, IconButton, ActionButton, InfoRow, InfoList, SideHeading, Avatar, StatusPill, Chip,
    Discussion,
} from '../../components/ui';
import { dueInfo, dueToneClass } from '../../utils/taskTiming';
import { taskStatusConfig } from '../../components/tasks/taskStatusConfig';
import { SubTaskList } from '../../components/tasks/SubTaskList';
import { SubmissionHistory } from '../../components/tasks/SubmissionHistory';
import { TaskTextDialog } from '../../components/tasks/TaskTextDialog';
import { TaskFormModal, type TaskFormMode } from './TaskFormModal';
import { formatDateTime } from '../../utils/dateTime';

type Dialog = 'submit' | 'approve' | 'reject' | 'deadline' | 'askTime' | 'approveOther' | 'decline' | null;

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

                    {t.pendingExtension && (
                        <PendingExtensionCard
                            request={t.pendingExtension}
                            canDecide={t.canDecideExtension}
                            busy={act.isPending}
                            onApprove={() => run(() => tasksApi.decideExtension(tenantId, t.id, true), 'Deadline extended')}
                            onApproveOther={() => setDialog('approveOther')}
                            onDecline={() => setDialog('decline')}
                        />
                    )}

                    {t.isOverdue && isMine && !t.canChangeDeadline && (
                        <p className="flex items-start gap-2 rounded-xl bg-red-50 px-3.5 py-2.5 text-sm text-red-700">
                            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
                            The deadline has passed, so the result can't be submitted. Ask {t.authorName ?? 'the task owner'} to reopen the task.
                        </p>
                    )}

                    <div className="flex flex-wrap gap-2">
                        {t.canClaim && <ActionButton icon={Hand} label="Claim task" tone="blue" onClick={() => run(() => tasksApi.claim(tenantId, t.id), 'Task claimed')} />}
                        {t.canSubmit && <ActionButton icon={Send} label={t.reviewer ? 'Submit for review' : 'Mark as done'} tone="emerald" onClick={() => setDialog('submit')} />}
                        {t.canReview && <ActionButton icon={CheckCircle2} label="Approve" tone="violet" onClick={() => setDialog('approve')} />}
                        {t.canReview && <ActionButton icon={RotateCcw} label="Send back" tone="rose" onClick={() => setDialog('reject')} />}
                        {t.canCancel && <ActionButton icon={Ban} label="Cancel task" tone="outline" onClick={() => confirm('Cancel this task? It can be restored later.') && run(() => tasksApi.cancel(tenantId, t.id), 'Task cancelled')} />}
                        {t.canRequestExtension && <ActionButton icon={Hourglass} label="Ask for more time" tone="outline" onClick={() => setDialog('askTime')} />}
                        {t.canChangeDeadline && (
                            <ActionButton
                                icon={CalendarPlus}
                                label={t.isOverdue ? 'Reopen with new deadline' : 'Change deadline'}
                                tone={t.isOverdue ? 'emerald' : 'outline'}
                                onClick={() => setDialog('deadline')}
                            />
                        )}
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
                            questionLabel={isMine ? `Ask ${t.authorName?.split(' ')[0] ?? 'the owner'}` : undefined}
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

                    <DeadlineHistory changes={t.deadlineChanges} requests={t.extensionRequests} />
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
            {t && dialog === 'deadline' && (
                <DeadlineDialog
                    title={t.isOverdue ? 'Reopen with a new deadline' : 'Change deadline'}
                    description={t.parentTaskId
                        ? 'Subtasks share the main task\'s deadline, so this changes it for the whole task.'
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
                    title="Ask for more time"
                    description={`${t.authorName ?? 'The task owner'} decides. The deadline stays as it is until then.`}
                    initial={t.deadline}
                    minimum={t.deadline}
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
                    title="Approve with another date"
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
                    title="Decline the request"
                    description="The deadline stays as it is."
                    label="Comment"
                    confirmLabel="Decline"
                    tone="rose"
                    busy={act.isPending}
                    onConfirm={(comment) => run(() => tasksApi.decideExtension(tenantId, t.id, false, undefined, comment || undefined), 'Request declined')}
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

/** An assignee's open request for more time; the owner answers it here. */
function PendingExtensionCard({ request, canDecide, busy, onApprove, onApproveOther, onDecline }: {
    request: TaskExtensionRequest;
    canDecide: boolean;
    busy: boolean;
    onApprove: () => void;
    onApproveOther: () => void;
    onDecline: () => void;
}) {
    return (
        <div className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm">
            <p className="flex items-center gap-2 font-semibold text-amber-900">
                <Hourglass className="h-4 w-4" />
                {request.requestedByName ?? 'An assignee'} asks for more time, until {formatDateTime(request.proposedDeadline)}
            </p>
            <p className="mt-1 whitespace-pre-wrap text-amber-900/80">{request.reason}</p>
            {canDecide ? (
                <div className="mt-3 flex flex-wrap gap-2">
                    <ActionButton icon={CheckCircle2} label="Approve" tone="emerald" disabled={busy} onClick={onApprove} />
                    <ActionButton icon={CalendarPlus} label="Another date" tone="outline" disabled={busy} onClick={onApproveOther} />
                    <ActionButton icon={X} label="Decline" tone="outline" disabled={busy} onClick={onDecline} />
                </div>
            ) : (
                <p className="mt-2 text-xs text-amber-800">Waiting for the task owner's answer. Asked {timeAgo(request.requestedAt)}.</p>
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

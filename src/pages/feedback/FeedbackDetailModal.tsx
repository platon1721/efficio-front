import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { X, Building2, Tag, CheckCircle2, Clock, User, Trash2, Target, Pencil, ShieldCheck, Lock, UserPlus, ListPlus, ListChecks, BadgeCheck } from 'lucide-react';
import { toast } from 'sonner';
import { useAuth } from '../../auth/AuthProvider';
import { feedbackApi } from '../../api/feedback';
import { getApiError } from '../../api/client';
import { timeAgo } from '../../utils/timeAgo';
import { statusConfig } from '../../components/feedbacks/FeedbackStatusConfig';
import {
    DetailModal, DetailSection, IconButton, ActionButton, InfoRow, InfoList, SideHeading, ActivityItem, StatusPill, Chip,
    Discussion,
} from '../../components/ui';
import { OfficialResponse } from '../../components/feedbacks/OfficialResponse';
import { EditFeedbackDialog } from './EditFeedbackDialog';
import { TaskComposer } from '../tasks/TaskComposer';
import { useAccess } from '../../access/AccessProvider';
import { Permissions, canAnywhere } from '../../access/permissions';

const taskStatusLabel: Record<string, string> = {
    Draft: 'draft, not published yet', Open: 'open', WaitingForReview: 'in review', Rejected: 'sent back', Completed: 'done', Cancelled: 'cancelled',
};

/**
 * Feedback detail in the shared DetailModal. When a manager opens it, the item becomes Reviewed (server-side, first time).
 * Shows description, departments, tags, an Info panel, a simple activity trail
 * derived from the timestamps, and comments. Reviewed items can be closed.
 */
export function FeedbackDetailModal({
                                        tenantId,
                                        feedbackId,
                                        onClose,
                                        onChanged,
                                        onDeleted,
                                    }: {
    tenantId: string;
    feedbackId: string;
    onClose: () => void;
    onChanged: () => void;
    onDeleted: () => void;
}) {
    const queryClient = useQueryClient();
    const { user } = useAuth();
    const navigate = useNavigate();
    const [creatingTask, setCreatingTask] = useState(false);
    const [editing, setEditing] = useState(false);
    const { context } = useAccess();
    const createsTasks = canAnywhere(context?.tenants.find((t) => t.tenantId === tenantId), Permissions.tasks.create);

    // Fetching by id marks it Reviewed on the server, if the user manages the feedback.
    const { data: f, isLoading, isSuccess } = useQuery({
        queryKey: ['feedback', tenantId, feedbackId],
        queryFn: () => feedbackApi.getById(tenantId, feedbackId),
        retry: false,
    });
    const canCreateTask = createsTasks && !!f?.canMakeTask;

    // The list is stale once we've opened (and possibly auto-reviewed) an item.
    useEffect(() => {
        if (isSuccess) onChanged();
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [isSuccess]);

    const { data: comments } = useQuery({
        queryKey: ['feedback-comments', tenantId, feedbackId],
        queryFn: () => feedbackApi.getComments(tenantId, feedbackId),
        enabled: !!f,
    });

    const refresh = () => {
        queryClient.invalidateQueries({ queryKey: ['feedback', tenantId, feedbackId] });
        onChanged();
    };

    const close = useMutation({
        mutationFn: () => feedbackApi.close(tenantId, feedbackId),
        onSuccess: () => {
            toast.success('Feedback closed');
            queryClient.invalidateQueries({ queryKey: ['feedback', tenantId, feedbackId] });
            onChanged();
        },
        onError: (e) => toast.error(getApiError(e).detail ?? 'Failed'),
    });

    const remove = useMutation({
        mutationFn: () => feedbackApi.remove(tenantId, feedbackId),
        onSuccess: () => {
            toast.success('Feedback deleted');
            onDeleted();
        },
        onError: (e) => toast.error(getApiError(e).detail ?? 'Failed'),
    });

    const addComment = useMutation({
        mutationFn: (body: string) => feedbackApi.addComment(tenantId, feedbackId, body),
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ['feedback-comments', tenantId, feedbackId] });
        },
        onError: (e) => toast.error(getApiError(e).detail ?? 'Failed'),
    });

    const editComment = useMutation({
        mutationFn: ({ commentId, body }: { commentId: string; body: string }) =>
            feedbackApi.editComment(tenantId, feedbackId, commentId, body),
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ['feedback-comments', tenantId, feedbackId] });
        },
        onError: (e) => toast.error(getApiError(e).detail ?? 'Failed'),
    });

    const deleteComment = useMutation({
        mutationFn: (commentId: string) => feedbackApi.deleteComment(tenantId, feedbackId, commentId),
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ['feedback-comments', tenantId, feedbackId] });
        },
        onError: (e) => toast.error(getApiError(e).detail ?? 'Failed'),
    });

    const cfg = f ? statusConfig[f.status] : null;

    return (
        <DetailModal
            onClose={onClose}
            badges={cfg && <StatusPill style={cfg} />}
            title={f?.title ?? 'Feedback'}
            actions={
                <>
                    {f?.canEdit && <IconButton title="Edit" onClick={() => setEditing(true)}><Pencil className="h-4 w-4" /></IconButton>}
                    {f?.canManage && (
                        <IconButton
                            title="Delete"
                            danger
                            disabled={remove.isPending}
                            onClick={() => { if (confirm('Delete this feedback? This cannot be undone.')) remove.mutate(); }}
                        >
                            <Trash2 className="h-4 w-4" />
                        </IconButton>
                    )}
                    <IconButton title="Close" onClick={onClose}><X className="h-4 w-4" /></IconButton>
                </>
            }
            loading={isLoading}
            missing={!f && 'This feedback was deleted, or you no longer have access to it.'}
            sideClass={cfg?.bg}
            main={f && (
                <>
                    <p className="whitespace-pre-wrap text-sm text-gray-700">{f.body}</p>

                    {(f.departments.length > 0 || f.tags.length > 0) && (
                        <div className="flex flex-wrap items-center gap-1.5">
                            {f.departments.map((d) => <Chip key={d.departmentId} icon={Building2} tone="blue">{d.name}</Chip>)}
                            {f.tags.map((t) => <Chip key={t} icon={Tag}>{t}</Chip>)}
                        </div>
                    )}

                    <OfficialResponse tenantId={tenantId} feedback={f} onChanged={refresh} />

                    {f.linkedTaskStatus === 'Draft' && (
                        <p className="flex items-center gap-3 rounded-xl border border-dashed border-stone-300 bg-stone-50 px-3.5 py-2.5 text-sm text-stone-700">
                            <ListChecks className="h-4 w-4 shrink-0 text-stone-500" />
                            A task is being prepared from this feedback. It shows up here once it is published.
                        </p>
                    )}
                    {f.linkedTaskStatus && f.linkedTaskStatus !== 'Draft' && !f.linkedTaskId && (
                        <p className="flex items-center gap-3 rounded-xl border border-emerald-200 bg-emerald-50 px-3.5 py-2.5 text-sm text-emerald-900">
                            <ListChecks className="h-4 w-4 shrink-0 text-emerald-700" />
                            Someone is working on this. Task · {taskStatusLabel[f.linkedTaskStatus] ?? f.linkedTaskStatus}
                        </p>
                    )}
                    {f.linkedTaskId && f.linkedTaskStatus !== 'Draft' && (
                        <Link
                            to={`/tasks?open=${f.linkedTaskId}`}
                            className="flex items-center gap-3 rounded-xl border border-emerald-200 bg-emerald-50 px-3.5 py-2.5 text-sm hover:bg-emerald-100"
                        >
                            <ListChecks className="h-4 w-4 shrink-0 text-emerald-700" />
                            <span className="min-w-0 flex-1">
                                <span className="block truncate font-medium text-emerald-900">{f.linkedTaskTitle}</span>
                                <span className="text-xs text-emerald-800/80">
                                    Task · {taskStatusLabel[f.linkedTaskStatus ?? 'Open'] ?? f.linkedTaskStatus}
                                </span>
                            </span>
                            <span className="text-xs font-medium text-emerald-700">Open task</span>
                        </Link>
                    )}

                    {f.status !== 'Closed' && (f.canManage || (canCreateTask && !f.linkedTaskStatus)) && (
                        <div className="flex flex-wrap gap-2">
                            {canCreateTask && !f.linkedTaskStatus && (
                                <ActionButton icon={ListPlus} label="Create task" tone="emerald" onClick={() => setCreatingTask(true)} />
                            )}
                            {f.canManage && (
                                <ActionButton icon={Lock} label="Close feedback" tone={f.linkedTaskStatus ? 'dark' : 'outline'} disabled={close.isPending} onClick={() => close.mutate()} />
                            )}
                        </div>
                    )}

                    <DetailSection
                        divided
                        title={<>Comments <span className="rounded-full bg-emerald-50 px-2 py-0.5 text-xs font-semibold text-emerald-700">{comments?.length ?? 0}</span></>}
                    >
                        <Discussion
                            comments={comments ?? []}
                            currentUserId={user?.id}
                            timeAgo={timeAgo}
                            busy={addComment.isPending}
                            onAdd={(body) => addComment.mutate(body)}
                            onEdit={(commentId, body) => editComment.mutate({ commentId, body })}
                            onDelete={(commentId) => deleteComment.mutate(commentId)}
                        />
                    </DetailSection>
                </>
            )}
            side={f && (
                <>
                    <InfoList>
                        <InfoRow icon={Target} label="Status"><StatusPill style={statusConfig[f.status]} /></InfoRow>
                        <InfoRow icon={User} label="From">{f.authorDepartmentName ?? '—'}</InfoRow>
                        <InfoRow icon={Pencil} label="Author">{f.authorName ?? '—'}</InfoRow>
                        {f.reviewedByName && <InfoRow icon={ShieldCheck} label="Reviewed by">{f.reviewedByName}</InfoRow>}
                        {f.closedByName && <InfoRow icon={Lock} label="Closed by">{f.closedByName}</InfoRow>}
                    </InfoList>

                    <div className="border-t border-black/5 pt-4">
                        <SideHeading>Activity</SideHeading>
                        <ol className="relative space-y-5">
                            <ActivityItem
                                icon={<UserPlus className="h-3.5 w-3.5 text-indigo-600" />}
                                ring="bg-indigo-50"
                                who={f.authorName ?? 'Someone'}
                                what="added the feedback"
                                when={timeAgo(f.createdAt)}
                                last={!f.reviewedAt && !f.respondedAt && !f.closedAt}
                            />
                            {f.reviewedAt && (
                                <ActivityItem
                                    icon={<CheckCircle2 className="h-3.5 w-3.5 text-green-600" />}
                                    ring="bg-green-50"
                                    who={f.reviewedByName ?? 'Someone'}
                                    what="reviewed it"
                                    when={timeAgo(f.reviewedAt)}
                                    last={!f.respondedAt && !f.closedAt}
                                />
                            )}
                            {f.respondedAt && (
                                <ActivityItem
                                    icon={<BadgeCheck className="h-3.5 w-3.5 text-violet-600" />}
                                    ring="bg-violet-50"
                                    who={f.respondedByName ?? 'Someone'}
                                    what="responded"
                                    when={timeAgo(f.respondedAt)}
                                    last={!f.closedAt}
                                />
                            )}
                            {f.closedAt && (
                                <ActivityItem
                                    icon={<Clock className="h-3.5 w-3.5 text-gray-500" />}
                                    ring="bg-gray-100"
                                    who={f.closedByName ?? 'Someone'}
                                    what="closed it"
                                    when={timeAgo(f.closedAt)}
                                    last
                                />
                            )}
                        </ol>
                    </div>
                </>
            )}
        >
            {f && editing && (
                <EditFeedbackDialog tenantId={tenantId} feedback={f} onClose={() => setEditing(false)} onSaved={() => { setEditing(false); refresh(); }} />
            )}
            {f && creatingTask && (
                <TaskComposer
                    tenantId={tenantId}
                    fromFeedback={{ id: f.id, title: f.title, body: f.body, departmentIds: f.departments.map((d) => d.departmentId) }}
                    onClose={(changed) => {
                        setCreatingTask(false);
                        if (changed) {
                            queryClient.invalidateQueries({ queryKey: ['feedback'] });
                            queryClient.invalidateQueries({ queryKey: ['tasks'] });
                            toast.success('Task draft saved — publish it from Tasks → Drafts');
                        }
                    }}
                    onPublished={(ids) => {
                        setCreatingTask(false);
                        queryClient.invalidateQueries({ queryKey: ['feedback'] });
                        queryClient.invalidateQueries({ queryKey: ['tasks'] });
                        onChanged();
                        onClose();
                        navigate(`/tasks?open=${ids[0]}`);
                    }}
                />
            )}
        </DetailModal>
    );
}

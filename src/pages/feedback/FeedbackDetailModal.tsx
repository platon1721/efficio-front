import { useEffect } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { X, Building2, Tag, CheckCircle2, Clock, User, Trash2, Target, Pencil, ShieldCheck, Lock, UserPlus } from 'lucide-react';
import { toast } from 'sonner';
import { useAuth } from '../../auth/AuthProvider';
import { feedbackApi } from '../../api/feedback';
import { getApiError } from '../../api/client';
import { timeAgo } from '../../utils/timeAgo';
import { statusConfig } from '../../components/feedbacks/FeedbackStatusConfig';
import {
    DetailModal, DetailSection, IconButton, ActionButton, InfoRow, InfoList, SideHeading, ActivityItem, StatusPill, Chip,
} from '../../components/ui';
import { CommentList } from '../../components/feedbacks/CommentList';

/**
 * Feedback detail in the shared DetailModal. Opening it marks the item Reviewed (server-side, first time).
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

    // Fetching by id marks it Reviewed on the server.
    const { data: f, isLoading, isSuccess } = useQuery({
        queryKey: ['feedback', tenantId, feedbackId],
        queryFn: () => feedbackApi.getById(tenantId, feedbackId),
    });

    // The list is stale once we've opened (and possibly auto-reviewed) an item.
    useEffect(() => {
        if (isSuccess) onChanged();
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [isSuccess]);

    const { data: comments } = useQuery({
        queryKey: ['feedback-comments', tenantId, feedbackId],
        queryFn: () => feedbackApi.getComments(tenantId, feedbackId),
    });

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
                    {f && (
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
            loading={isLoading || !f}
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

                    {f.status !== 'Closed' && (
                        <div className="flex flex-wrap gap-2">
                            <ActionButton icon={Lock} label="Close feedback" tone="dark" disabled={close.isPending} onClick={() => close.mutate()} />
                        </div>
                    )}

                    <DetailSection
                        divided
                        title={<>Comments <span className="rounded-full bg-emerald-50 px-2 py-0.5 text-xs font-semibold text-emerald-700">{comments?.length ?? 0}</span></>}
                    >
                        <CommentList
                            comments={comments ?? []}
                            currentUserId={user?.id}
                            onAdd={(body) => addComment.mutate(body)}
                            onEdit={(commentId, body) => editComment.mutate({ commentId, body })}
                            onDelete={(commentId) => deleteComment.mutate(commentId)}
                            isAdding={addComment.isPending}
                            timeAgo={timeAgo}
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
                                last={!f.reviewedAt && !f.closedAt}
                            />
                            {f.reviewedAt && (
                                <ActivityItem
                                    icon={<CheckCircle2 className="h-3.5 w-3.5 text-green-600" />}
                                    ring="bg-green-50"
                                    who={f.reviewedByName ?? 'Someone'}
                                    what="reviewed it"
                                    when={timeAgo(f.reviewedAt)}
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
        />
    );
}

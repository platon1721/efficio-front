import { useEffect } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { X, Building2, Tag, CheckCircle2, Clock, User, Trash2, Target, Pencil, ShieldCheck, Lock, UserPlus } from 'lucide-react';
import { toast } from 'sonner';
import { useAuth } from '../../auth/AuthProvider';
import { feedbackApi } from '../../api/feedback';
import { getApiError } from '../../api/client';
import { timeAgo } from '../../utils/timeAgo';
import { StatusBadge } from '../../components/feedbacks/StatusBadge';
import { CommentList } from '../../components/feedbacks/CommentList';

/**
 * Feedback detail. Opening it marks the item Reviewed (server-side, first time).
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

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/30 p-4">
            <div className="flex max-h-[90vh] w-full max-w-3xl flex-col rounded-lg bg-white shadow-xl">
                {/* Header */}
                <div className="flex items-center justify-between border-b border-gray-100 px-5 py-4">
                    <div className="flex items-center gap-3">
                        {f && <StatusBadge status={f.status} />}
                        <h2 className="font-semibold text-gray-900">{f?.title ?? 'Feedback'}</h2>
                    </div>
                    <div className="flex items-center gap-2">
                        {f && f.status !== 'Closed' && (
                            <button
                                onClick={() => close.mutate()}
                                disabled={close.isPending}
                                className="rounded-md bg-gray-900 px-3 py-1.5 text-sm font-medium text-white hover:bg-gray-800 disabled:opacity-50"
                            >
                                Close feedback
                            </button>
                        )}
                        {f && (
                            <button
                                onClick={() => {
                                    if (confirm('Delete this feedback? This cannot be undone.')) remove.mutate();
                                }}
                                disabled={remove.isPending}
                                className="rounded-md p-2 text-gray-400 hover:bg-red-50 hover:text-red-600 disabled:opacity-50"
                                title="Delete feedback"
                            >
                                <Trash2 className="h-4 w-4" />
                            </button>
                        )}
                        <button onClick={onClose} className="rounded p-1 text-gray-400 hover:bg-gray-100">
                            <X className="h-4 w-4" />
                        </button>
                    </div>
                </div>

                {isLoading || !f ? (
                    <div className="p-8 text-center text-sm text-gray-500">Loading…</div>
                ) : (
                    <div className="grid flex-1 grid-cols-3 gap-0 overflow-hidden">
                        {/* Left: content + comments */}
                        <div className="col-span-2 space-y-5 overflow-y-auto p-5">
                            <p className="whitespace-pre-wrap text-sm text-gray-700">{f.body}</p>

                            {/* About departments */}
                            {f.departments.length > 0 && (
                                <div className="flex flex-wrap items-center gap-1.5">
                                    <span className="text-xs text-gray-400">About:</span>
                                    {f.departments.map((d) => (
                                        <span key={d.departmentId} className="inline-flex items-center gap-1 rounded-md bg-blue-50 px-2 py-0.5 text-xs text-blue-700">
                      <Building2 className="h-3 w-3" />
                                            {d.name}
                    </span>
                                    ))}
                                </div>
                            )}

                            {/* Tags */}
                            {f.tags.length > 0 && (
                                <div className="flex flex-wrap gap-1.5">
                                    {f.tags.map((t) => (
                                        <span key={t} className="inline-flex items-center gap-1 rounded-md bg-gray-100 px-2 py-0.5 text-xs text-gray-600">
                      <Tag className="h-3 w-3" />
                                            {t}
                    </span>
                                    ))}
                                </div>
                            )}

                            {/* Comments */}
                            <div className="border-t border-gray-100 pt-4">
                                <h4 className="mb-3 flex items-center gap-2 text-sm font-semibold text-gray-900">
                                    Comments
                                    <span className="rounded-full bg-emerald-50 px-2 py-0.5 text-xs font-semibold text-emerald-700">
                    {comments?.length ?? 0}
                  </span>
                                </h4>
                                <CommentList
                                    comments={comments ?? []}
                                    currentUserId={user?.id}
                                    onAdd={(body) => addComment.mutate(body)}
                                    onEdit={(commentId, body) => editComment.mutate({ commentId, body })}
                                    onDelete={(commentId) => deleteComment.mutate(commentId)}
                                    isAdding={addComment.isPending}
                                    timeAgo={timeAgo}
                                />
                            </div>
                        </div>

                        {/* Right: info + activity */}
                        <div className="col-span-1 space-y-6 overflow-y-auto border-l border-gray-100 bg-gray-50/50 p-5">
                            <div>
                                <h4 className="mb-3 text-xs font-semibold uppercase tracking-wide text-gray-400">Info</h4>
                                <dl className="space-y-3 text-sm">
                                    <div className="flex items-center justify-between">
                                        <dt className="flex items-center gap-2 text-gray-500">
                                            <Target className="h-4 w-4 text-gray-400" /> Status
                                        </dt>
                                        <dd><StatusBadge status={f.status} /></dd>
                                    </div>
                                    <div className="flex items-center justify-between">
                                        <dt className="flex items-center gap-2 text-gray-500">
                                            <User className="h-4 w-4 text-gray-400" /> From
                                        </dt>
                                        <dd className="font-semibold text-gray-900">{f.authorDepartmentName ?? '—'}</dd>
                                    </div>
                                    <div className="flex items-center justify-between">
                                        <dt className="flex items-center gap-2 text-gray-500">
                                            <Pencil className="h-4 w-4 text-gray-400" /> Author
                                        </dt>
                                        <dd className="font-semibold text-gray-900">{f.authorName ?? '—'}</dd>
                                    </div>
                                    {f.reviewedByName && (
                                        <div className="flex items-center justify-between">
                                            <dt className="flex items-center gap-2 text-gray-500">
                                                <ShieldCheck className="h-4 w-4 text-gray-400" /> Reviewed by
                                            </dt>
                                            <dd className="font-semibold text-gray-900">{f.reviewedByName}</dd>
                                        </div>
                                    )}
                                    {f.closedByName && (
                                        <div className="flex items-center justify-between">
                                            <dt className="flex items-center gap-2 text-gray-500">
                                                <Lock className="h-4 w-4 text-gray-400" /> Closed by
                                            </dt>
                                            <dd className="font-semibold text-gray-900">{f.closedByName}</dd>
                                        </div>
                                    )}
                                </dl>
                            </div>

                            {/* Activity trail — connected dots, derived from timestamps */}
                            <div>
                                <h4 className="mb-3 text-xs font-semibold uppercase tracking-wide text-gray-400">Activity</h4>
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
                        </div>
                    </div>
                )}
            </div>
        </div>
    );
}

/** One node on the activity timeline: an icon in a ring, connected by a line. */
function ActivityItem({
                          icon, ring, who, what, when, last,
                      }: {
    icon: React.ReactNode;
    ring: string;
    who: string;
    what: string;
    when: string;
    last?: boolean;
}) {
    return (
        <li className="flex gap-3">
            <div className="relative flex flex-col items-center">
                <span className={`flex h-7 w-7 items-center justify-center rounded-full ${ring}`}>{icon}</span>
                {!last && <span className="absolute top-7 h-full w-px bg-gray-200" />}
            </div>
            <div className="pb-1 text-xs">
                <div className="text-gray-700">
                    <span className="font-semibold">{who}</span> {what}
                </div>
                <div className="mt-0.5 text-gray-400">{when}</div>
            </div>
        </li>
    );
}
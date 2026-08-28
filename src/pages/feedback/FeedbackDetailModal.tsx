import { useEffect } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { X, Building2, Tag, CheckCircle2, Clock, User } from 'lucide-react';
import { toast } from 'sonner';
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
                                    }: {
    tenantId: string;
    feedbackId: string;
    onClose: () => void;
    onChanged: () => void;
}) {
    const queryClient = useQueryClient();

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

    const addComment = useMutation({
        mutationFn: (body: string) => feedbackApi.addComment(tenantId, feedbackId, body),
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
                                <h4 className="mb-3 text-sm font-semibold text-gray-900">Comments</h4>
                                <CommentList
                                    comments={comments ?? []}
                                    onAdd={(body) => addComment.mutate(body)}
                                    isAdding={addComment.isPending}
                                    timeAgo={timeAgo}
                                />
                            </div>
                        </div>

                        {/* Right: info + activity */}
                        <div className="col-span-1 space-y-5 overflow-y-auto border-l border-gray-100 bg-gray-50/50 p-5">
                            <div>
                                <h4 className="mb-2 text-xs font-semibold uppercase tracking-wide text-gray-400">Info</h4>
                                <dl className="space-y-2 text-sm">
                                    <div className="flex justify-between">
                                        <dt className="text-gray-500">Status</dt>
                                        <dd><StatusBadge status={f.status} /></dd>
                                    </div>
                                    <div className="flex justify-between">
                                        <dt className="text-gray-500">From</dt>
                                        <dd className="font-medium text-gray-900">{f.authorDepartmentName ?? '—'}</dd>
                                    </div>
                                    <div className="flex justify-between">
                                        <dt className="text-gray-500">Author</dt>
                                        <dd className="font-medium text-gray-900">{f.authorName ?? '—'}</dd>
                                    </div>
                                    {f.reviewedByName && (
                                        <div className="flex justify-between">
                                            <dt className="text-gray-500">Reviewed by</dt>
                                            <dd className="font-medium text-gray-900">{f.reviewedByName}</dd>
                                        </div>
                                    )}
                                    {f.closedByName && (
                                        <div className="flex justify-between">
                                            <dt className="text-gray-500">Closed by</dt>
                                            <dd className="font-medium text-gray-900">{f.closedByName}</dd>
                                        </div>
                                    )}
                                </dl>
                            </div>

                            {/* Activity trail — derived from timestamps */}
                            <div>
                                <h4 className="mb-2 text-xs font-semibold uppercase tracking-wide text-gray-400">Activity</h4>
                                <ol className="space-y-3">
                                    <li className="flex gap-2.5">
                                        <User className="mt-0.5 h-4 w-4 shrink-0 text-gray-400" />
                                        <div className="text-xs">
                                            <div className="text-gray-700">
                                                <span className="font-medium">{f.authorName ?? 'Someone'}</span> added the feedback
                                            </div>
                                            <div className="text-gray-400">{timeAgo(f.createdAt)}</div>
                                        </div>
                                    </li>
                                    {f.reviewedAt && (
                                        <li className="flex gap-2.5">
                                            <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-green-500" />
                                            <div className="text-xs">
                                                <div className="text-gray-700">
                                                    <span className="font-medium">{f.reviewedByName ?? 'Someone'}</span> reviewed it
                                                </div>
                                                <div className="text-gray-400">{timeAgo(f.reviewedAt)}</div>
                                            </div>
                                        </li>
                                    )}
                                    {f.closedAt && (
                                        <li className="flex gap-2.5">
                                            <Clock className="mt-0.5 h-4 w-4 shrink-0 text-gray-400" />
                                            <div className="text-xs">
                                                <div className="text-gray-700">
                                                    <span className="font-medium">{f.closedByName ?? 'Someone'}</span> closed it
                                                </div>
                                                <div className="text-gray-400">{timeAgo(f.closedAt)}</div>
                                            </div>
                                        </li>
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
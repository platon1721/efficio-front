import { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { MessageSquare, Plus, Tag, Building2, ChevronRight } from 'lucide-react';
import { useAccess } from '../../access/AccessProvider';
import { feedbackApi } from '../../api/feedback';
import { timeAgo } from '../../utils/timeAgo';
import { StatusBadge } from '../../components/feedbacks/StatusBadge';
import { CreateFeedbackModal } from './CreateFeedbackModal';
import { FeedbackDetailModal } from './FeedbackDetailModal';

// Filter values shown in the UI. Kept as an explicit list — InProgress is
// intentionally not surfaced until the Tasks module makes it reachable.
type Filter = 'all' | 'New' | 'Reviewed' | 'Closed';

const filters: { key: Filter; label: string }[] = [
    { key: 'all', label: 'All' },
    { key: 'New', label: 'New' },
    { key: 'Reviewed', label: 'Reviewed' },
    { key: 'Closed', label: 'Closed' },
];

export function FeedbackPage() {
    const { context, activeTenant, activeDepartment, isAllContexts } = useAccess();
    const [showCreate, setShowCreate] = useState(false);
    const [openId, setOpenId] = useState<string | null>(null);
    const [filter, setFilter] = useState<Filter>('all');
    const queryClient = useQueryClient();

    const tenant = activeTenant ?? context?.tenants.find((t) => t.workDepartments.length > 0) ?? null;
    const tenantId = tenant?.tenantId;

    const { data: items, isLoading } = useQuery({
        queryKey: ['feedback', tenantId],
        queryFn: () => feedbackApi.getByTenant(tenantId!),
        enabled: !!tenantId,
    });

    const refresh = () => queryClient.invalidateQueries({ queryKey: ['feedback', tenantId] });

    if (!tenantId) {
        return (
            <div className="rounded-lg border border-dashed border-gray-300 p-8 text-center">
                <MessageSquare className="mx-auto h-8 w-8 text-gray-300" />
                <p className="mt-2 text-sm text-gray-500">
                    You don't work anywhere yet. Feedback is available once you belong to a department.
                </p>
            </div>
        );
    }

    const counts: Record<Filter, number> = {
        all: items?.length ?? 0,
        New: items?.filter((f) => f.status === 'New').length ?? 0,
        Reviewed: items?.filter((f) => f.status === 'Reviewed').length ?? 0,
        Closed: items?.filter((f) => f.status === 'Closed').length ?? 0,
    };

    const visible = (items ?? []).filter((f) =>
        filter === 'all' ? true : f.status === filter
    );

    const reviewedTitle = (f: { reviewedByName?: string; reviewedAt?: string }) =>
        f.reviewedByName ? `Reviewed by ${f.reviewedByName}${f.reviewedAt ? ` · ${timeAgo(f.reviewedAt)}` : ''}` : undefined;

    return (
        <div className="space-y-6">
            <div className="flex items-center justify-between">
                <div>
                    <h1 className="text-2xl font-bold text-gray-900">Feedback</h1>
                    <p className="text-sm text-gray-500">
                        {tenant?.name}
                        {isAllContexts ? ' · all departments' : activeDepartment ? ` · ${activeDepartment.name}` : ''}
                    </p>
                </div>
                {activeDepartment ? (
                    <button
                        onClick={() => setShowCreate(true)}
                        className="inline-flex items-center gap-1.5 rounded-md bg-emerald-600 px-3 py-2 text-sm font-medium text-white hover:bg-emerald-700"
                    >
                        <Plus className="h-4 w-4" />
                        Add feedback
                    </button>
                ) : (
                    <div className="flex items-center gap-2 rounded-md border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-700">
                        <Building2 className="h-4 w-4" />
                        Select a department in the context switcher to add feedback
                    </div>
                )}
            </div>

            {/* Status filters */}
            <div className="flex gap-1.5">
                {filters.map((f) => (
                    <button
                        key={f.key}
                        onClick={() => setFilter(f.key)}
                        className={`rounded-full px-3 py-1 text-sm font-medium ${
                            filter === f.key
                                ? 'bg-gray-900 text-white'
                                : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
                        }`}
                    >
                        {f.label}
                        <span className={`ml-1.5 ${filter === f.key ? 'text-gray-300' : 'text-gray-400'}`}>
              {counts[f.key]}
            </span>
                    </button>
                ))}
            </div>

            {isLoading ? (
                <p className="text-sm text-gray-500">Loading…</p>
            ) : visible.length > 0 ? (
                <div className="space-y-2">
                    {visible.map((f) => (
                        <button
                            key={f.id}
                            onClick={() => setOpenId(f.id)}
                            className="flex w-full items-center gap-4 rounded-xl border border-gray-200 bg-white p-4 text-left hover:border-gray-300 hover:shadow-sm"
                        >
                            <div className="min-w-0 flex-1">
                                <div className="flex items-center gap-2">
                                    <h3 className="truncate font-semibold text-gray-900">{f.title}</h3>
                                    <StatusBadge status={f.status} title={reviewedTitle(f)} />
                                </div>
                                <p className="mt-0.5 truncate text-sm text-gray-500">{f.body}</p>
                                <div className="mt-2 flex flex-wrap items-center gap-1.5">
                                    {f.departments.map((d) => (
                                        <span key={d.departmentId} className="inline-flex items-center gap-1 rounded-md bg-blue-50 px-2 py-0.5 text-xs text-blue-700">
                      <Building2 className="h-3 w-3" />
                                            {d.name}
                    </span>
                                    ))}
                                    {f.tags.map((t) => (
                                        <span key={t} className="inline-flex items-center gap-1 rounded-md bg-gray-100 px-2 py-0.5 text-xs text-gray-600">
                      <Tag className="h-3 w-3" />
                                            {t}
                    </span>
                                    ))}
                                </div>
                            </div>
                            <div className="flex shrink-0 flex-col items-end gap-1 text-xs text-gray-400">
                                <span>{timeAgo(f.createdAt)}</span>
                                <ChevronRight className="h-4 w-4" />
                            </div>
                        </button>
                    ))}
                </div>
            ) : (
                <div className="rounded-lg border border-dashed border-gray-300 p-8 text-center">
                    <MessageSquare className="mx-auto h-8 w-8 text-gray-300" />
                    <p className="mt-2 text-sm text-gray-500">
                        {filter === 'all' ? 'No feedback yet. Add the first one!' : `No ${filter.toLowerCase()} feedback.`}
                    </p>
                </div>
            )}

            {showCreate && activeDepartment && (
                <CreateFeedbackModal
                    tenantId={tenantId}
                    authorDepartmentId={activeDepartment.departmentId}
                    authorDepartmentName={activeDepartment.name}
                    onClose={() => setShowCreate(false)}
                    onCreated={() => { setShowCreate(false); refresh(); }}
                />
            )}

            {openId && (
                <FeedbackDetailModal
                    tenantId={tenantId}
                    feedbackId={openId}
                    onClose={() => setOpenId(null)}
                    onChanged={refresh}
                />
            )}
        </div>
    );
}
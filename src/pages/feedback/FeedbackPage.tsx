import { useState, useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { MessageSquare, Plus, Building2 } from 'lucide-react';
import { useAccess } from '../../access/AccessProvider';
import { feedbackApi } from '../../api/feedback';
import { timeAgo } from '../../utils/timeAgo';
import { FeedbackCard } from '../../components/feedbacks/FeedbackCard';
import { FeedbackFilterTabs, type FeedbackFilter } from '../../components/feedbacks/FeedbackFilterTabs';
import { FeedbackSearchFilters, matchesDate, type DateFilter } from '../../components/feedbacks/FeedbackSearchFilters';
import { CreateFeedbackModal } from './CreateFeedbackModal';
import { FeedbackDetailModal } from './FeedbackDetailModal';

export function FeedbackPage() {
    const { context, activeTenant, activeDepartment, isAllContexts } = useAccess();
    const [showCreate, setShowCreate] = useState(false);
    const [openId, setOpenId] = useState<string | null>(null);
    const [filter, setFilter] = useState<FeedbackFilter>('all');
    const [search, setSearch] = useState('');
    const [date, setDate] = useState<DateFilter>({ preset: 'all' });
    const [searchParams, setSearchParams] = useSearchParams();
    const queryClient = useQueryClient();

    const tenant = activeTenant ?? context?.tenants.find((t) => t.workDepartments.length > 0) ?? null;
    const tenantId = tenant?.tenantId;

    const { data: items, isLoading } = useQuery({
        queryKey: ['feedback', tenantId],
        queryFn: () => feedbackApi.getByTenant(tenantId!),
        enabled: !!tenantId,
    });

    // Open a feedback's detail when arriving from a notification (?open=<id>).
    useEffect(() => {
        const toOpen = searchParams.get('open');
        if (toOpen) {
            setOpenId(toOpen);
            searchParams.delete('open');
            setSearchParams(searchParams, { replace: true });
        }
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);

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

    const counts: Record<FeedbackFilter, number> = {
        all: items?.length ?? 0,
        New: items?.filter((f) => f.status === 'New').length ?? 0,
        InProgress: items?.filter((f) => f.status === 'InProgress').length ?? 0,
        Reviewed: items?.filter((f) => f.status === 'Reviewed').length ?? 0,
        Closed: items?.filter((f) => f.status === 'Closed').length ?? 0,
    };

    const visible = (items ?? []).filter((f) => {
        // Status
        if (filter !== 'all' && f.status !== filter) return false;
        // Date
        if (!matchesDate(f.createdAt, date)) return false;
        // Search: title, tags, or author (live, case-insensitive)
        const q = search.trim().toLowerCase();
        if (q) {
            const inTitle = f.title.toLowerCase().includes(q);
            const inTags = f.tags.some((t) => t.toLowerCase().includes(q));
            const inAuthor = (f.authorName ?? '').toLowerCase().includes(q);
            if (!inTitle && !inTags && !inAuthor) return false;
        }
        return true;
    });

    return (
        <div className="space-y-6">
            {/* Header */}
            <div className="flex items-start justify-between gap-4">
                <div className="flex items-center gap-3">
          <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-indigo-50">
            <MessageSquare className="h-6 w-6 text-indigo-600" />
          </span>
                    <div>
                        <h1 className="text-2xl font-bold text-gray-900">Feedback</h1>
                        <p className="text-sm text-gray-500">
                            {tenant?.name}
                            {isAllContexts ? ' · all departments' : activeDepartment ? ` · ${activeDepartment.name}` : ''}
                        </p>
                    </div>
                </div>

                {activeDepartment ? (
                    <button
                        onClick={() => setShowCreate(true)}
                        className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-emerald-700"
                    >
                        <Plus className="h-4 w-4" />
                        Add feedback
                    </button>
                ) : (
                    <button
                        className="flex items-center gap-2 rounded-lg border border-gray-200 bg-white px-4 py-2.5 text-left text-xs text-gray-500 hover:bg-gray-50"
                        onClick={() => {}}
                    >
                        <Building2 className="h-5 w-5 text-indigo-400" />
                        <span>Select a department in the context switcher<br />to add feedback</span>
                    </button>
                )}
            </div>

            {/* Status filters */}
            <FeedbackFilterTabs active={filter} counts={counts} onChange={setFilter} />

            {/* Search + date filters */}
            <FeedbackSearchFilters search={search} onSearch={setSearch} date={date} onDate={setDate} />

            {/* List */}
            {isLoading ? (
                <p className="text-sm text-gray-500">Loading…</p>
            ) : visible.length > 0 ? (
                <div className="space-y-3">
                    {visible.map((f) => (
                        <FeedbackCard key={f.id} feedback={f} timeAgo={timeAgo} onOpen={() => setOpenId(f.id)} />
                    ))}
                </div>
            ) : (
                <div className="rounded-lg border border-dashed border-gray-300 p-8 text-center">
                    <MessageSquare className="mx-auto h-8 w-8 text-gray-300" />
                    <p className="mt-2 text-sm text-gray-500">
                        {search || date.preset !== 'all' || filter !== 'all'
                            ? 'No feedback matches your filters.'
                            : 'No feedback yet. Add the first one!'}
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
                    onDeleted={() => { setOpenId(null); refresh(); }}
                />
            )}
        </div>
    );
}
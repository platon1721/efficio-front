import { useState, useEffect, useMemo } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { MessageSquare, Plus, Building2 } from 'lucide-react';
import { useAccess } from '../../access/AccessProvider';
import { feedbackApi } from '../../api/feedback';
import { timeAgo } from '../../utils/timeAgo';
import { FeedbackCard } from '../../components/feedbacks/FeedbackCard';
import {
    FeedbackToolbar, feedbackStatusTabs, matchesDate, compareFeedback,
    type FeedbackFilter, type DateFilter, type FeedbackSort,
} from '../../components/feedbacks/FeedbackFilterTabs';
import { PageHeader, PrimaryButton, HeaderHint, UnderlineTabs, EmptyState, CardList } from '../../components/ui';
import { CreateFeedbackModal } from './CreateFeedbackModal';
import { FeedbackDetailModal } from './FeedbackDetailModal';
import { Permissions } from '../../access/permissions';
import { Modules, hasModule } from '../../access/modules';
import { useWorkTenant } from '../../access/useWorkTenant';

export function FeedbackPage() {
    const { activeDepartment, isAllContexts, hasPermission } = useAccess();
    const canCreate = !!activeDepartment && hasPermission(Permissions.feedback.create);
    const [showCreate, setShowCreate] = useState(false);
    const [openId, setOpenId] = useState<string | null>(null);
    const [filter, setFilter] = useState<FeedbackFilter>('all');
    const [search, setSearch] = useState('');
    const [date, setDate] = useState<DateFilter>({ preset: 'all' });
    const [department, setDepartment] = useState('all');
    const [sort, setSort] = useState<FeedbackSort>('newest');
    const [searchParams, setSearchParams] = useSearchParams();
    const queryClient = useQueryClient();

    const tenant = useWorkTenant(Modules.feedback);
    const tenantId = tenant?.tenantId;
    const enabled = hasModule(tenant, Modules.feedback);

    const { data: items = [], isLoading } = useQuery({
        queryKey: ['feedback', tenantId],
        queryFn: () => feedbackApi.getByTenant(tenantId!),
        enabled: !!tenantId && enabled,
    });

    // Links from notifications and the dashboard:
    // ?open=<id> opens an item, ?status= sets the tab, ?new=1 opens the form.
    useEffect(() => {
        const open = searchParams.get('open');
        const status = searchParams.get('status');
        const isNew = searchParams.get('new');
        if (!open && !status && !isNew) return;
        if (open) setOpenId(open);
        if (status && ['all', 'New', 'InProgress', 'Reviewed', 'Closed'].includes(status)) setFilter(status as FeedbackFilter);
        if (isNew) setShowCreate(true);
        ['open', 'status', 'new'].forEach((k) => searchParams.delete(k));
        setSearchParams(searchParams, { replace: true });
    }, [searchParams, setSearchParams]);

    // Departments the feedback is about, for the department filter.
    const departments = useMemo(() => {
        const map = new Map<string, string>();
        items.forEach((f) => f.departments.forEach((d) => map.set(d.departmentId, d.name)));
        return [...map].map(([id, name]) => ({ id, name })).sort((a, b) => a.name.localeCompare(b.name));
    }, [items]);

    const refresh = () => queryClient.invalidateQueries({ queryKey: ['feedback', tenantId] });

    if (!tenantId) {
        return <EmptyState icon={MessageSquare} text="You don't work anywhere yet. Feedback is available once you belong to a department." />;
    }
    if (!enabled) {
        return <EmptyState icon={MessageSquare} text={`${tenant?.name} doesn't use the Feedback module.`} />;
    }

    const inScope = items.filter((f) => matchesDate(f.createdAt, date)
        && (department === 'all' || f.departments.some((d) => d.departmentId === department)));

    const q = search.trim().toLowerCase();
    const visible = inScope
        .filter((f) => filter === 'all' || f.status === filter)
        .filter((f) => !q
            || f.title.toLowerCase().includes(q)
            || f.tags.some((t) => t.toLowerCase().includes(q))
            || (f.authorName ?? '').toLowerCase().includes(q))
        .sort(compareFeedback(sort));

    const filtered = filter !== 'all' || q !== '' || date.preset !== 'all' || department !== 'all';
    const resetFilters = () => { setFilter('all'); setSearch(''); setDate({ preset: 'all' }); setDepartment('all'); };

    return (
        <div className="space-y-6">
            <PageHeader
                icon={MessageSquare}
                tone="indigo"
                title="Feedback"
                subtitle={`${tenant?.name ?? ''}${isAllContexts ? ' · all departments' : activeDepartment ? ` · ${activeDepartment.name}` : ''}`}
                action={activeDepartment
                    ? canCreate && <PrimaryButton icon={Plus} onClick={() => setShowCreate(true)}>Add feedback</PrimaryButton>
                    : <HeaderHint icon={Building2}>Select a department in the context switcher to add feedback</HeaderHint>}
            />

            <div className="space-y-4">
                <UnderlineTabs items={feedbackStatusTabs(inScope)} active={filter} onChange={setFilter} />
                <FeedbackToolbar
                    search={search} onSearch={setSearch}
                    date={date} onDate={setDate}
                    department={department} onDepartment={setDepartment} departments={departments}
                    sort={sort} onSort={setSort}
                />
            </div>

            <CardList
                loading={isLoading}
                empty={
                    <EmptyState
                        icon={MessageSquare}
                        text={items.length === 0 ? canCreate ? 'No feedback yet. Add the first one.' : 'No feedback yet.' : 'No feedback matches these filters.'}
                        actionLabel={items.length > 0 && filtered ? 'Clear filters' : undefined}
                        onAction={resetFilters}
                    />
                }
            >
                {visible.map((f) => <FeedbackCard key={f.id} feedback={f} timeAgo={timeAgo} onOpen={() => setOpenId(f.id)} />)}
            </CardList>

            {showCreate && activeDepartment && canCreate && (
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

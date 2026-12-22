import { useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { ListChecks, ListTodo, Plus } from 'lucide-react';
import { useAccess } from '../../access/AccessProvider';
import { useAuth } from '../../auth/AuthProvider';
import { tasksApi } from '../../api/tasks';
import type { TaskPerson } from '../../types/api';
import { TaskCard } from '../../components/tasks/TaskCard';
import {
    scopeTabs, stateOptions, matchesScope, matchesState, matchesSearch, matchesExtra, compareTasks, noExtraFilters,
    type TaskScope, type TaskStateFilter, type TaskSort, type TaskExtraFilters,
} from '../../components/tasks/TaskFilterTabs';
import { taskFocusTiles } from '../../components/tasks/TaskFocus';
import { PageHeader, PrimaryButton, StatTiles, UnderlineTabs, EmptyState, CardList } from '../../components/ui';
import { TaskToolbar } from '../../components/tasks/TaskToolbar';
import { TaskFormModal } from './TaskFormModal';
import { TaskDetailModal } from './TaskDetailModal';

const SCOPES: TaskScope[] = ['all', 'mine', 'review', 'pool', 'created'];

export function TasksPage() {
    const { context, activeTenant, activeDepartment, isAllContexts } = useAccess();
    const { user } = useAuth();
    const queryClient = useQueryClient();
    const [searchParams, setSearchParams] = useSearchParams();
    const [scope, setScope] = useState<TaskScope>('all');
    const [state, setState] = useState<TaskStateFilter>('any');
    const [department, setDepartment] = useState('all');
    const [extra, setExtra] = useState<TaskExtraFilters>(noExtraFilters);
    const [sort, setSort] = useState<TaskSort>('deadline');
    const [search, setSearch] = useState('');
    const [creating, setCreating] = useState(false);
    const [openId, setOpenId] = useState<string | null>(null);

    const tenant = activeTenant ?? context?.tenants.find((t) => t.workDepartments.length > 0) ?? null;
    const tenantId = tenant?.tenantId;

    const { data: tasks = [], isLoading } = useQuery({
        queryKey: ['tasks', tenantId],
        queryFn: () => tasksApi.getByTenant(tenantId!),
        enabled: !!tenantId,
    });

    // Links from notifications and the dashboard:
    // ?open=<id> opens a task, ?scope=&state= set the filters, ?new=1 opens the form.
    useEffect(() => {
        const open = searchParams.get('open');
        const sc = searchParams.get('scope');
        const st = searchParams.get('state');
        const isNew = searchParams.get('new');
        if (!open && !sc && !st && !isNew) return;
        if (open) setOpenId(open);
        if (sc && SCOPES.includes(sc as TaskScope)) setScope(sc as TaskScope);
        if (st && stateOptions.some((o) => o.value === st)) setState(st as TaskStateFilter);
        if (isNew) setCreating(true);
        ['open', 'scope', 'state', 'new'].forEach((k) => searchParams.delete(k));
        setSearchParams(searchParams, { replace: true });
    }, [searchParams, setSearchParams]);

    // Departments and people that actually appear in the list, for the filters.
    const departments = useMemo(() => {
        const map = new Map<string, string>();
        tasks.forEach((t) => map.set(t.departmentId, t.departmentName ?? 'Department'));
        return [...map].map(([id, name]) => ({ id, name })).sort((a, b) => a.name.localeCompare(b.name));
    }, [tasks]);
    const people = useMemo(() => {
        const map = new Map<string, TaskPerson>();
        tasks.forEach((t) => t.assignees.forEach((a) => map.set(a.userId, a)));
        return [...map.values()].sort((a, b) => (a.name ?? '').localeCompare(b.name ?? ''));
    }, [tasks]);

    const refresh = () => queryClient.invalidateQueries({ queryKey: ['tasks', tenantId] });

    if (!tenantId) {
        return <EmptyState icon={ListTodo} text="Tasks appear once you belong to a department." />;
    }

    const inDepartment = tasks.filter((t) => department === 'all' || t.departmentId === department);
    const visible = inDepartment
        .filter((t) => matchesScope(t, scope, user?.id) && matchesState(t, state) && matchesExtra(t, extra) && matchesSearch(t, search))
        .sort(compareTasks(sort));

    const scopeCounts = Object.fromEntries(
        SCOPES.map((k) => [k, inDepartment.filter((t) => matchesScope(t, k, user?.id) && matchesState(t, 'open')).length]),
    ) as Record<TaskScope, number>;

    const filtered = scope !== 'all' || state !== 'any' || department !== 'all' || search.trim() !== ''
        || extra.priorities.length > 0 || extra.assigneeId !== null;
    const resetFilters = () => {
        setScope('all'); setState('any'); setDepartment('all'); setSearch(''); setExtra(noExtraFilters);
    };

    return (
        <div className="space-y-6">
            <PageHeader
                icon={ListChecks}
                tone="emerald"
                title="Tasks"
                subtitle={`${tenant?.name ?? ''}${isAllContexts ? ' · all departments' : activeDepartment ? ` · ${activeDepartment.name}` : ''}`}
                action={<PrimaryButton icon={Plus} onClick={() => setCreating(true)}>Add task</PrimaryButton>}
            />

            <StatTiles items={taskFocusTiles(inDepartment, user?.id, (sc, st) => { setScope(sc); setState(st); })} />

            <div className="space-y-4">
                <UnderlineTabs items={scopeTabs(scopeCounts)} active={scope} onChange={setScope} />
                <TaskToolbar
                    search={search} onSearch={setSearch}
                    state={state} onState={setState}
                    department={department} onDepartment={setDepartment} departments={departments}
                    extra={extra} onExtra={setExtra} people={people}
                    sort={sort} onSort={setSort}
                />
            </div>

            <CardList
                loading={isLoading}
                empty={
                    <EmptyState
                        icon={ListTodo}
                        text={tasks.length === 0 ? 'No tasks yet. Add the first one to get the team going.' : 'No tasks match these filters.'}
                        actionLabel={tasks.length > 0 && filtered ? 'Clear filters' : undefined}
                        onAction={resetFilters}
                    />
                }
            >
                {visible.map((t) => (
                    <TaskCard key={t.id} task={t} showDepartment={department === 'all' && departments.length > 1} onOpen={() => setOpenId(t.id)} />
                ))}
            </CardList>

            {creating && (
                <TaskFormModal
                    tenantId={tenantId}
                    mode={{ kind: 'create', defaultDepartmentId: activeDepartment?.departmentId }}
                    onClose={() => setCreating(false)}
                    onSaved={(ids) => { setCreating(false); refresh(); if (ids.length === 1) setOpenId(ids[0]); }}
                />
            )}

            {openId && (
                <TaskDetailModal
                    key={openId}
                    tenantId={tenantId}
                    taskId={openId}
                    onNavigate={setOpenId}
                    onClose={() => setOpenId(null)}
                    onChanged={refresh}
                />
            )}
        </div>
    );
}

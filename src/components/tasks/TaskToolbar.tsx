import { Layers, Building2, SlidersHorizontal, ArrowUpDown } from 'lucide-react';
import type { TaskPerson, TaskPriority } from '../../types/api';
import { Toolbar, SearchInput, Dropdown, PopoverButton } from '../ui';
import { priorityConfig } from './taskStatusConfig';
import {
    stateOptions, sortOptions, noExtraFilters,
    type TaskStateFilter, type TaskSort, type TaskExtraFilters,
} from './TaskFilterTabs';

const priorities: TaskPriority[] = ['High', 'Medium', 'Low'];

/** Search, status, department, the rarer filters, and sort. */
export function TaskToolbar({
    search, onSearch, state, onState, department, onDepartment, departments,
    extra, onExtra, people, sort, onSort,
}: {
    search: string;
    onSearch: (v: string) => void;
    state: TaskStateFilter;
    onState: (v: TaskStateFilter) => void;
    department: string;
    onDepartment: (v: string) => void;
    departments: { id: string; name: string }[];
    extra: TaskExtraFilters;
    onExtra: (v: TaskExtraFilters) => void;
    people: TaskPerson[];
    sort: TaskSort;
    onSort: (v: TaskSort) => void;
}) {
    const activeExtra = extra.priorities.length + (extra.assigneeId ? 1 : 0);
    const togglePriority = (p: TaskPriority) =>
        onExtra({ ...extra, priorities: extra.priorities.includes(p) ? extra.priorities.filter((x) => x !== p) : [...extra.priorities, p] });

    return (
        <Toolbar>
            <SearchInput value={search} onChange={onSearch} placeholder="Search tasks or people…" />
            <Dropdown icon={<Layers className="h-4 w-4" />} prefix="Status" value={state} options={stateOptions} onChange={onState} />
            {departments.length > 1 && (
                <Dropdown
                    icon={<Building2 className="h-4 w-4" />}
                    prefix="Department"
                    value={department}
                    options={[{ value: 'all', label: 'All departments' }, ...departments.map((d) => ({ value: d.id, label: d.name }))]}
                    onChange={onDepartment}
                />
            )}
            <PopoverButton icon={<SlidersHorizontal className="h-4 w-4" />} label="Filters" activeCount={activeExtra}>
                {(close) => (
                    <div className="space-y-4">
                        <div>
                            <p className="mb-2 text-xs font-semibold text-gray-500">Priority</p>
                            <div className="flex gap-1.5">
                                {priorities.map((p) => {
                                    const on = extra.priorities.includes(p);
                                    const cfg = priorityConfig[p];
                                    return (
                                        <button
                                            key={p}
                                            type="button"
                                            onClick={() => togglePriority(p)}
                                            aria-pressed={on}
                                            className={`inline-flex flex-1 items-center justify-center gap-1.5 rounded-lg border px-2 py-1.5 text-sm transition ${
                                                on ? `${cfg.bg} ${cfg.text} border-current font-medium` : 'border-gray-200 text-gray-600 hover:bg-gray-50'
                                            }`}
                                        >
                                            <span className={`h-1.5 w-1.5 rounded-full ${cfg.dot}`} /> {cfg.label}
                                        </button>
                                    );
                                })}
                            </div>
                        </div>
                        <div>
                            <p className="mb-2 text-xs font-semibold text-gray-500">Assignee</p>
                            <select
                                value={extra.assigneeId ?? ''}
                                onChange={(e) => onExtra({ ...extra, assigneeId: e.target.value || null })}
                                className="w-full rounded-lg border border-gray-200 px-3 py-2 text-sm focus:border-emerald-400 focus:outline-none focus:ring-2 focus:ring-emerald-100"
                            >
                                <option value="">Anyone</option>
                                {people.map((p) => <option key={p.userId} value={p.userId}>{p.name ?? 'Unknown'}</option>)}
                            </select>
                        </div>
                        <PopoverFooter onClear={() => onExtra(noExtraFilters)} canClear={activeExtra > 0} onDone={close} />
                    </div>
                )}
            </PopoverButton>
            <Dropdown icon={<ArrowUpDown className="h-4 w-4" />} prefix="Sort by" value={sort} options={sortOptions} onChange={onSort} align="right" />
        </Toolbar>
    );
}

export function PopoverFooter({ onClear, canClear, onDone }: { onClear: () => void; canClear: boolean; onDone: () => void }) {
    return (
        <div className="flex justify-between border-t border-gray-100 pt-3">
            <button type="button" onClick={onClear} disabled={!canClear} className="text-sm text-gray-500 hover:text-gray-800 disabled:opacity-40">Clear</button>
            <button type="button" onClick={onDone} className="rounded-lg bg-emerald-600 px-3 py-1.5 text-sm font-medium text-white hover:bg-emerald-700">Done</button>
        </div>
    );
}

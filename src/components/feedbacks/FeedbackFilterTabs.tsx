import { Calendar, Building2, ArrowUpDown } from 'lucide-react';
import type { Feedback, FeedbackStatus } from '../../types/api';
import { Toolbar, SearchInput, Dropdown, type TabItem } from '../ui';
import { statusConfig } from './FeedbackStatusConfig';

export type FeedbackFilter = 'all' | FeedbackStatus;
export type FeedbackSort = 'newest' | 'oldest' | 'title';
export type DatePreset = 'all' | 'today' | 'week' | 'month' | 'custom';

export interface DateFilter {
    preset: DatePreset;
    from?: string;  // yyyy-mm-dd when preset === 'custom'
    to?: string;
}

const order: FeedbackStatus[] = ['New', 'InProgress', 'Reviewed', 'Closed'];

/** Status tabs, each with its count. */
export function feedbackStatusTabs(items: Feedback[]): TabItem<FeedbackFilter>[] {
    return [
        { key: 'all', label: 'All', count: items.length },
        ...order.map((s) => ({ key: s, label: statusConfig[s].label, count: items.filter((f) => f.status === s).length })),
    ];
}

const dateOptions: { value: DatePreset; label: string }[] = [
    { value: 'all', label: 'All time' },
    { value: 'today', label: 'Today' },
    { value: 'week', label: 'This week' },
    { value: 'month', label: 'This month' },
    { value: 'custom', label: 'Custom range' },
];

const sortOptions: { value: FeedbackSort; label: string }[] = [
    { value: 'newest', label: 'Newest' },
    { value: 'oldest', label: 'Oldest' },
    { value: 'title', label: 'Title' },
];

const short = (d?: string) => (d ? new Date(d).toLocaleDateString(undefined, { day: 'numeric', month: 'short' }) : '…');

/** Search, date, department and sort — the same toolbar shape as Tasks. */
export function FeedbackToolbar({
    search, onSearch, date, onDate, department, onDepartment, departments, sort, onSort,
}: {
    search: string;
    onSearch: (v: string) => void;
    date: DateFilter;
    onDate: (d: DateFilter) => void;
    department: string;
    onDepartment: (v: string) => void;
    departments: { id: string; name: string }[];
    sort: FeedbackSort;
    onSort: (v: FeedbackSort) => void;
}) {
    const inputClass = 'w-full rounded-lg border border-gray-200 px-2.5 py-1.5 text-sm focus:border-emerald-400 focus:outline-none focus:ring-2 focus:ring-emerald-100';
    return (
        <Toolbar>
            <SearchInput value={search} onChange={onSearch} placeholder="Search title, tags or author…" />
            <Dropdown
                icon={<Calendar className="h-4 w-4" />}
                prefix="Date"
                value={date.preset}
                options={dateOptions}
                onChange={(p) => onDate(p === 'custom' ? { preset: 'custom', from: date.from, to: date.to } : { preset: p })}
                valueLabel={date.preset === 'custom' && (date.from || date.to) ? `${short(date.from)} – ${short(date.to)}` : undefined}
                footer={date.preset === 'custom' ? () => (
                    <div className="grid grid-cols-2 gap-2">
                        <label className="text-xs text-gray-500">From
                            <input type="date" value={date.from ?? ''} onChange={(e) => onDate({ ...date, from: e.target.value || undefined })} className={`mt-1 ${inputClass}`} />
                        </label>
                        <label className="text-xs text-gray-500">To
                            <input type="date" value={date.to ?? ''} onChange={(e) => onDate({ ...date, to: e.target.value || undefined })} className={`mt-1 ${inputClass}`} />
                        </label>
                    </div>
                ) : undefined}
            />
            {departments.length > 1 && (
                <Dropdown
                    icon={<Building2 className="h-4 w-4" />}
                    prefix="Department"
                    value={department}
                    options={[{ value: 'all', label: 'All departments' }, ...departments.map((d) => ({ value: d.id, label: d.name }))]}
                    onChange={onDepartment}
                />
            )}
            <Dropdown icon={<ArrowUpDown className="h-4 w-4" />} prefix="Sort by" value={sort} options={sortOptions} onChange={onSort} align="right" />
        </Toolbar>
    );
}

/** True if the given ISO timestamp falls within the date filter. */
export function matchesDate(iso: string, date: DateFilter): boolean {
    if (date.preset === 'all') return true;
    const d = new Date(iso);
    const now = new Date();
    if (date.preset === 'today') return d.toDateString() === now.toDateString();
    if (date.preset === 'week') { const from = new Date(now); from.setDate(now.getDate() - 7); return d >= from; }
    if (date.preset === 'month') { const from = new Date(now); from.setMonth(now.getMonth() - 1); return d >= from; }
    if (date.from && d < new Date(date.from)) return false;
    if (date.to) {
        const to = new Date(date.to);
        to.setHours(23, 59, 59, 999); // include the whole "to" day
        if (d > to) return false;
    }
    return true;
}

export function compareFeedback(sort: FeedbackSort) {
    return (a: Feedback, b: Feedback) => {
        if (sort === 'title') return a.title.localeCompare(b.title);
        const diff = new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
        return sort === 'oldest' ? -diff : diff;
    };
}

import { Search, Calendar, X } from 'lucide-react';

export type DatePreset = 'all' | 'today' | 'week' | 'month' | 'custom';

export interface DateFilter {
    preset: DatePreset;
    from?: string;  // ISO date (yyyy-mm-dd) when preset === 'custom'
    to?: string;
}

const presets: { key: DatePreset; label: string }[] = [
    { key: 'all', label: 'All time' },
    { key: 'today', label: 'Today' },
    { key: 'week', label: 'This week' },
    { key: 'month', label: 'This month' },
];

/**
 * Search box (matches title, tags, author) + date filter (quick presets and a
 * custom range). Search is live; date is applied by the parent via matchesDate.
 */
export function FeedbackSearchFilters({
                                          search,
                                          onSearch,
                                          date,
                                          onDate,
                                      }: {
    search: string;
    onSearch: (v: string) => void;
    date: DateFilter;
    onDate: (d: DateFilter) => void;
}) {
    return (
        <div className="flex flex-wrap items-center gap-3">
            {/* Search */}
            <div className="relative min-w-[240px] flex-1">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
                <input
                    value={search}
                    onChange={(e) => onSearch(e.target.value)}
                    placeholder="Search title, tags, author…"
                    className="w-full rounded-lg border border-gray-200 py-2 pl-9 pr-8 text-sm focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
                />
                {search && (
                    <button
                        onClick={() => onSearch('')}
                        className="absolute right-2 top-1/2 -translate-y-1/2 rounded p-0.5 text-gray-400 hover:bg-gray-100"
                    >
                        <X className="h-4 w-4" />
                    </button>
                )}
            </div>

            {/* Date presets */}
            <div className="flex items-center gap-1.5">
                {presets.map((p) => (
                    <button
                        key={p.key}
                        onClick={() => onDate({ preset: p.key })}
                        className={`rounded-lg px-3 py-2 text-sm font-medium transition ${
                            date.preset === p.key
                                ? 'bg-indigo-600 text-white'
                                : 'bg-white text-gray-600 ring-1 ring-gray-200 hover:bg-gray-50'
                        }`}
                    >
                        {p.label}
                    </button>
                ))}
            </div>

            {/* Custom range */}
            <div className="flex items-center gap-1.5 rounded-lg bg-white px-2 py-1 ring-1 ring-gray-200">
                <Calendar className="h-4 w-4 text-gray-400" />
                <input
                    type="date"
                    value={date.preset === 'custom' ? (date.from ?? '') : ''}
                    onChange={(e) => onDate({ preset: 'custom', from: e.target.value, to: date.to })}
                    className="border-0 bg-transparent p-1 text-sm text-gray-600 focus:outline-none"
                />
                <span className="text-gray-300">–</span>
                <input
                    type="date"
                    value={date.preset === 'custom' ? (date.to ?? '') : ''}
                    onChange={(e) => onDate({ preset: 'custom', from: date.from, to: e.target.value })}
                    className="border-0 bg-transparent p-1 text-sm text-gray-600 focus:outline-none"
                />
            </div>
        </div>
    );
}

/** True if the given ISO timestamp falls within the date filter. */
export function matchesDate(iso: string, date: DateFilter): boolean {
    if (date.preset === 'all') return true;

    const d = new Date(iso);
    const now = new Date();

    if (date.preset === 'today') {
        return d.toDateString() === now.toDateString();
    }
    if (date.preset === 'week') {
        const weekAgo = new Date(now);
        weekAgo.setDate(now.getDate() - 7);
        return d >= weekAgo;
    }
    if (date.preset === 'month') {
        const monthAgo = new Date(now);
        monthAgo.setMonth(now.getMonth() - 1);
        return d >= monthAgo;
    }
    if (date.preset === 'custom') {
        if (date.from && d < new Date(date.from)) return false;
        if (date.to) {
            const to = new Date(date.to);
            to.setHours(23, 59, 59, 999); // include the whole "to" day
            if (d > to) return false;
        }
        return true;
    }
    return true;
}
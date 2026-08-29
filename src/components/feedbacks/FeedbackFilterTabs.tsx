import { List } from 'lucide-react';
import type { FeedbackStatus } from '../../types/api';
import { statusConfig } from './feedbackStatusConfig';

export type FeedbackFilter = 'all' | FeedbackStatus;

/**
 * Filter pills: All + one per status, each with its icon and a count. The
 * active pill fills with a dark background; the rest show their status color.
 */
export function FeedbackFilterTabs({
                                       active,
                                       counts,
                                       onChange,
                                   }: {
    active: FeedbackFilter;
    counts: Record<FeedbackFilter, number>;
    onChange: (f: FeedbackFilter) => void;
}) {
    const order: FeedbackFilter[] = ['all', 'New', 'InProgress', 'Reviewed', 'Closed'];

    return (
        <div className="flex flex-wrap gap-2">
            {order.map((key) => {
                const isActive = active === key;

                if (key === 'all') {
                    return (
                        <button
                            key={key}
                            onClick={() => onChange('all')}
                            className={`inline-flex items-center gap-2 rounded-full px-4 py-2 text-sm font-semibold transition ${
                                isActive ? 'bg-indigo-600 text-white' : 'bg-white text-gray-700 ring-1 ring-gray-200 hover:bg-gray-50'
                            }`}
                        >
                            <List className="h-4 w-4" />
                            All
                            <span className={isActive ? 'text-indigo-200' : 'text-gray-400'}>{counts.all}</span>
                        </button>
                    );
                }

                const cfg = statusConfig[key];
                const Icon = cfg.icon;
                return (
                    <button
                        key={key}
                        onClick={() => onChange(key)}
                        className={`inline-flex items-center gap-2 rounded-full px-4 py-2 text-sm font-semibold transition ${
                            isActive
                                ? 'bg-white text-gray-900 ring-2 ' + cfg.ring
                                : 'bg-white text-gray-700 ring-1 ring-gray-200 hover:bg-gray-50'
                        }`}
                    >
                        <Icon className={`h-4 w-4 ${cfg.iconColor}`} />
                        {cfg.label}
                        <span className="text-gray-400">{counts[key]}</span>
                    </button>
                );
            })}
        </div>
    );
}
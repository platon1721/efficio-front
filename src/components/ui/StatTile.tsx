import { ChevronRight, type LucideIcon } from 'lucide-react';

const tones = {
    red: 'bg-red-50 text-red-600',
    emerald: 'bg-emerald-50 text-emerald-600',
    amber: 'bg-amber-50 text-amber-600',
    blue: 'bg-blue-50 text-blue-600',
    violet: 'bg-violet-50 text-violet-600',
    gray: 'bg-gray-100 text-gray-500',
} as const;

export type StatTone = keyof typeof tones;

export interface StatTileItem {
    key: string;
    label: string;
    count: number;
    icon: LucideIcon;
    tone: StatTone;
    onClick?: () => void;
}

/** A row of count shortcuts; each one jumps to the matching filter. */
export function StatTiles({ items }: { items: StatTileItem[] }) {
    return (
        <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
            {items.map((i) => {
                const Icon = i.icon;
                return (
                    <button
                        key={i.key}
                        onClick={i.onClick}
                        className="group flex items-center gap-3.5 rounded-2xl border border-gray-200 bg-white px-4 py-3.5 text-left transition hover:border-gray-300 hover:shadow-sm"
                    >
                        <span className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl ${tones[i.tone]}`}>
                            <Icon className="h-5 w-5" />
                        </span>
                        <span className="min-w-0 flex-1">
                            <span className="block text-2xl font-bold leading-none tabular-nums text-gray-900">{i.count}</span>
                            <span className="mt-1.5 block truncate text-sm text-gray-600">{i.label}</span>
                        </span>
                        <ChevronRight className="h-4 w-4 shrink-0 text-gray-400 transition group-hover:translate-x-0.5 group-hover:text-gray-600" />
                    </button>
                );
            })}
        </div>
    );
}

import type { ReactNode } from 'react';
import type { LucideIcon } from 'lucide-react';

const tones = {
    gray: 'bg-gray-100 text-gray-600',
    blue: 'bg-blue-50 text-blue-700',
    violet: 'bg-violet-50 text-violet-700',
    emerald: 'bg-emerald-50 text-emerald-700',
    red: 'bg-red-50 text-red-700',
    amber: 'bg-amber-50 text-amber-700',
    brand: 'bg-brand-50 text-brand-700',
} as const;

export type ChipTone = keyof typeof tones;

/** Small labelled fact on a card: department, tag, reviewer… */
export function Chip({ icon: Icon, tone = 'gray', children, title }: { icon?: LucideIcon; tone?: ChipTone; children: ReactNode; title?: string }) {
    return (
        <span title={title} className={`inline-flex max-w-full items-center gap-1 truncate whitespace-nowrap rounded-md px-2 py-0.5 text-xs font-medium ${tones[tone]}`}>
            {Icon && <Icon className="h-3 w-3 shrink-0" />}
            {children}
        </span>
    );
}

/** Status pill used in detail headers and lists. */
export function StatusPill({ style }: { style: { label: string; text: string; bg: string; borderSoft: string } }) {
    return (
        <span className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-xs font-medium ${style.bg} ${style.text} ${style.borderSoft}`}>
            <span className="h-1.5 w-1.5 rounded-full bg-current opacity-70" />
            {style.label}
        </span>
    );
}

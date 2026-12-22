import type { ReactNode } from 'react';
import { ChevronRight } from 'lucide-react';
import type { StatusStyle } from './statusStyle';

/**
 * The one list row every module uses: status block, then title, one line of
 * text and a row of chips, then a right-hand column (who/when, or time left).
 * Every card has the same height, whatever it holds.
 */
export function ListCard({
    status, title, titleAddon, subtitle, meta, aside, onOpen, alert, finished,
}: {
    status: StatusStyle;
    title: string;
    titleAddon?: ReactNode;
    subtitle?: string;
    meta?: ReactNode;
    aside?: ReactNode;
    onOpen: () => void;
    /** Red border, e.g. overdue. */
    alert?: boolean;
    /** Struck-through title and faded card. */
    finished?: boolean;
}) {
    const Icon = status.icon;
    return (
        <button
            onClick={onOpen}
            className={`group flex h-28 w-full items-stretch overflow-hidden rounded-2xl border-2 bg-white text-left transition hover:shadow-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 ${
                alert ? 'border-red-200' : status.borderSoft
            } ${finished ? 'opacity-75' : ''}`}
        >
            <div className={`flex w-24 shrink-0 flex-col items-center justify-center gap-1.5 ${status.bg}`}>
                <Icon className={`h-5 w-5 ${status.iconColor}`} />
                <span className={`px-1 text-center text-xs font-semibold leading-tight ${status.text}`}>{status.label}</span>
            </div>

            <div className="flex min-w-0 flex-1 flex-col justify-center gap-1 px-5">
                <div className="flex min-w-0 items-center gap-2">
                    <h3 className={`truncate text-base font-semibold ${finished ? 'text-gray-400 line-through' : 'text-gray-900'}`}>{title}</h3>
                    {titleAddon}
                </div>
                {subtitle && <p className="truncate text-sm text-gray-500">{subtitle}</p>}
                {meta && <div className="mt-1 flex min-w-0 flex-wrap items-center gap-x-2 gap-y-1 overflow-hidden text-xs text-gray-500" style={{ maxHeight: '1.5rem' }}>{meta}</div>}
            </div>

            {aside && (
                <div className="flex w-44 shrink-0 flex-col items-end justify-center border-l border-gray-100 px-4 text-right">
                    {aside}
                </div>
            )}
            <div className="flex shrink-0 items-center pr-4 pl-1">
                <ChevronRight className="h-5 w-5 text-gray-300 transition group-hover:translate-x-0.5 group-hover:text-gray-400" />
            </div>
        </button>
    );
}

/** Right column: a name with avatar over a time. */
export function AsidePerson({ avatar, name, when }: { avatar: ReactNode; name: string; when: string }) {
    return (
        <>
            <span className="flex max-w-full items-center gap-2">
                <span className="truncate text-sm font-medium text-gray-900">{name}</span>
                {avatar}
            </span>
            <span className="mt-1 text-xs text-gray-400">{when}</span>
        </>
    );
}

/** Right column: a big value over a small caption (e.g. "5 h" / "late"). */
export function AsideValue({ value, caption, valueClass = 'text-gray-900', captionClass = 'text-gray-400' }: {
    value: string; caption: string; valueClass?: string; captionClass?: string;
}) {
    return (
        <>
            <span className={`text-xl font-bold leading-tight tabular-nums ${valueClass}`}>{value}</span>
            <span className={`text-xs ${captionClass}`}>{caption}</span>
        </>
    );
}

/** The list itself, with loading and empty states. */
export function CardList({ loading, empty, children }: { loading?: boolean; empty: ReactNode; children: ReactNode[] }) {
    if (loading) return <p className="text-sm text-gray-500">Loading…</p>;
    if (children.length === 0) return <>{empty}</>;
    return <div className="space-y-3">{children}</div>;
}

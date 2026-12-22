import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { ChevronRight, type LucideIcon } from 'lucide-react';

/** Dashboard card: icon + title, an optional count and "View all" link, then content. */
export function DashCard({
    icon: Icon, iconClass, title, count, viewAll, children, className = '',
}: {
    icon: LucideIcon;
    /** Tile colours, e.g. "bg-emerald-50 text-emerald-700". */
    iconClass: string;
    title: string;
    count?: number;
    viewAll?: string;
    children: ReactNode;
    className?: string;
}) {
    return (
        <section className={`flex flex-col rounded-2xl border border-gray-200 bg-white p-5 ${className}`}>
            <div className="mb-4 flex items-center justify-between gap-3">
                <h3 className="flex items-center gap-2.5 text-base font-semibold text-gray-900">
                    <span className={`flex h-9 w-9 items-center justify-center rounded-xl ${iconClass}`}>
                        <Icon className="h-5 w-5" />
                    </span>
                    {title}
                    {count !== undefined && (
                        <span className="rounded-full bg-gray-100 px-2 py-0.5 text-xs font-semibold tabular-nums text-gray-600">{count}</span>
                    )}
                </h3>
                {viewAll && (
                    <Link to={viewAll} className="inline-flex items-center gap-0.5 text-sm font-medium text-emerald-700 hover:text-emerald-900">
                        View all <ChevronRight className="h-4 w-4" />
                    </Link>
                )}
            </div>
            <div className="flex-1">{children}</div>
        </section>
    );
}

/** One clickable line in a dashboard list. */
export function DashRow({ to, children }: { to: string; children: ReactNode }) {
    return (
        <Link to={to} className="flex items-center gap-3 rounded-xl px-2.5 py-2 transition hover:bg-gray-50">
            {children}
        </Link>
    );
}

/** Quiet line for an empty list. */
export function DashEmpty({ children }: { children: ReactNode }) {
    return <p className="rounded-xl bg-gray-50 px-3 py-4 text-center text-sm text-gray-500">{children}</p>;
}

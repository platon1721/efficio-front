import { Overlay } from './Overlay';
import type { ReactNode } from 'react';
import type { LucideIcon } from 'lucide-react';

/**
 * The detail window every module uses: a header (badges, title, icon actions),
 * the work on the left and the facts on the right, tinted by status.
 * Closes on the X, a click outside, or Escape.
 */
export function DetailModal({
    onClose, above, badges, title, actions, loading, missing, main, side, sideClass = 'bg-gray-50/60', children,
}: {
    /** Close: the X, a click outside, or Escape. */
    onClose: () => void;
    /** Small line above the badges, e.g. a link back to the parent. */
    above?: ReactNode;
    badges?: ReactNode;
    title: string;
    actions: ReactNode;
    loading?: boolean;
    /** Text shown when the item could not be loaded. */
    missing?: string | false;
    main: ReactNode;
    side: ReactNode;
    sideClass?: string;
    /** Dialogs opened from inside the window. */
    children?: ReactNode;
}) {
    return (
        <Overlay onDismiss={onClose}>
            <div className="flex max-h-[90vh] w-full max-w-4xl flex-col overflow-hidden rounded-2xl bg-white shadow-xl">
                <div className="flex items-start justify-between gap-3 border-b border-gray-100 px-6 py-4">
                    <div className="min-w-0">
                        {above}
                        {badges && <div className="flex flex-wrap items-center gap-2">{badges}</div>}
                        <h2 className="mt-1.5 text-lg font-semibold leading-snug text-gray-900">{title}</h2>
                    </div>
                    <div className="flex shrink-0 items-center gap-1">{actions}</div>
                </div>

                {loading ? (
                    <div className="p-10 text-center text-sm text-gray-500">Loading…</div>
                ) : missing ? (
                    <div className="p-10 text-center text-sm text-gray-500">{missing}</div>
                ) : (
                    <div className="grid min-h-0 flex-1 grid-cols-5 overflow-hidden">
                        <div className="col-span-3 space-y-5 overflow-y-auto p-6">{main}</div>
                        <div className={`col-span-2 space-y-5 overflow-y-auto border-l border-gray-100 p-5 text-sm ${sideClass}`}>{side}</div>
                    </div>
                )}
            </div>
            {children}
        </Overlay>
    );
}

export function IconButton({ title, danger, onClick, disabled, children }: {
    title: string; danger?: boolean; onClick: () => void; disabled?: boolean; children: ReactNode;
}) {
    return (
        <button
            title={title}
            aria-label={title}
            onClick={onClick}
            disabled={disabled}
            className={`rounded-lg p-2 text-gray-400 transition disabled:opacity-40 ${danger ? 'hover:bg-red-50 hover:text-red-600' : 'hover:bg-gray-100 hover:text-gray-600'}`}
        >
            {children}
        </button>
    );
}

const actionTones = {
    emerald: 'bg-brand-gradient text-white shadow-sm shadow-brand-500/20 hover:brightness-110',
    blue: 'bg-brand-600 text-white hover:bg-brand-700',
    violet: 'bg-violet-600 text-white hover:bg-violet-700',
    rose: 'bg-rose-600 text-white hover:bg-rose-700',
    dark: 'bg-gray-900 text-white hover:bg-gray-800',
    outline: 'border border-gray-300 bg-white text-gray-600 hover:bg-gray-50',
} as const;

/** A labelled button in a detail window's action row. */
export function ActionButton({ icon: Icon, label, tone, onClick, disabled }: {
    icon: LucideIcon; label: string; tone: keyof typeof actionTones; onClick: () => void; disabled?: boolean;
}) {
    return (
        <button onClick={onClick} disabled={disabled} className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-sm font-medium transition disabled:opacity-50 ${actionTones[tone]}`}>
            <Icon className="h-4 w-4" /> {label}
        </button>
    );
}

/** A titled group in either column. */
export function DetailSection({ title, extra, children, divided }: { title?: ReactNode; extra?: ReactNode; children: ReactNode; divided?: boolean }) {
    return (
        <section className={divided ? 'border-t border-gray-100 pt-5' : ''}>
            {(title || extra) && (
                <div className="mb-3 flex items-center justify-between gap-2">
                    <h4 className="flex items-center gap-2 text-sm font-semibold text-gray-900">{title}</h4>
                    {extra}
                </div>
            )}
            {children}
        </section>
    );
}

/** Small heading for the side column. */
export function SideHeading({ children }: { children: ReactNode }) {
    return <h4 className="mb-2.5 text-xs font-semibold text-gray-500">{children}</h4>;
}

export function InfoRow({ icon: Icon, label, children }: { icon: LucideIcon; label: string; children: ReactNode }) {
    return (
        <div className="flex items-start justify-between gap-3">
            <span className="flex shrink-0 items-center gap-2 text-gray-500"><Icon className="h-4 w-4 text-gray-400" /> {label}</span>
            <span className="min-w-0 text-right font-medium text-gray-900">{children}</span>
        </div>
    );
}

export function InfoList({ children }: { children: ReactNode }) {
    return <div className="space-y-3">{children}</div>;
}

/** One step on an activity timeline: icon in a ring, joined by a line. */
export function ActivityItem({ icon, ring, who, what, when, last }: {
    icon: ReactNode; ring: string; who: string; what: string; when: string; last?: boolean;
}) {
    return (
        <li className="flex gap-3">
            <div className="relative flex flex-col items-center">
                <span className={`flex h-7 w-7 items-center justify-center rounded-full ${ring}`}>{icon}</span>
                {!last && <span className="absolute top-7 h-full w-px bg-gray-200" />}
            </div>
            <div className="pb-1 text-xs">
                <div className="text-gray-700"><span className="font-semibold">{who}</span> {what}</div>
                <div className="mt-0.5 text-gray-400">{when}</div>
            </div>
        </li>
    );
}

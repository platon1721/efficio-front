import type { ReactNode } from 'react';
import { Building2, type LucideIcon } from 'lucide-react';

const tones = {
    emerald: 'bg-emerald-50 text-emerald-700',
    indigo: 'bg-indigo-50 text-indigo-600',
    amber: 'bg-amber-50 text-amber-600',
    sky: 'bg-sky-50 text-sky-600',
} as const;

export type PageTone = keyof typeof tones;

/** Module page header: icon tile, title, where you are, and the main action. */
export function PageHeader({
    icon: Icon, tone, title, subtitle, subtitleIcon: SubIcon = Building2, action,
}: {
    icon: LucideIcon;
    tone: PageTone;
    title: string;
    subtitle?: ReactNode;
    /** Icon before the subtitle; the building by default. */
    subtitleIcon?: LucideIcon;
    action?: ReactNode;
}) {
    return (
        <div className="flex items-center justify-between gap-4 max-sm:flex-wrap">
            <div className="flex min-w-0 items-center gap-4">
                <span className={`flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl ${tones[tone]}`}>
                    <Icon className="h-7 w-7" />
                </span>
                <div className="min-w-0">
                    <h1 className="text-2xl font-bold text-gray-900">{title}</h1>
                    {subtitle && (
                        <p className="mt-0.5 flex items-center gap-1.5 truncate text-sm text-gray-500">
                            <SubIcon className="h-4 w-4 shrink-0" /> {subtitle}
                        </p>
                    )}
                </div>
            </div>
            {action}
        </div>
    );
}

/** The gradient "Add …" button used in page headers. */
export function PrimaryButton({ icon: Icon, children, onClick, disabled }: {
    icon?: LucideIcon;
    children: ReactNode;
    onClick: () => void;
    disabled?: boolean;
}) {
    return (
        <button
            onClick={onClick}
            disabled={disabled}
            className="inline-flex shrink-0 items-center gap-2 rounded-xl bg-brand-gradient px-5 py-3 text-sm font-semibold text-white shadow-sm transition hover:brightness-110 disabled:opacity-50"
        >
            {Icon && <Icon className="h-4 w-4" />} {children}
        </button>
    );
}

/** Shown in place of an action that needs something first, e.g. a department. */
export function HeaderHint({ icon: Icon, children }: { icon: LucideIcon; children: ReactNode }) {
    return (
        <div className="flex max-w-xs shrink-0 items-center gap-3 rounded-xl border border-gray-200 bg-white px-4 py-2.5 text-xs text-gray-500">
            <Icon className="h-5 w-5 shrink-0 text-gray-400" />
            <span>{children}</span>
        </div>
    );
}

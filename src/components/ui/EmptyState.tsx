import type { LucideIcon } from 'lucide-react';

/** Dashed box for "nothing here", with an optional way out. */
export function EmptyState({ icon: Icon, text, actionLabel, onAction }: {
    icon: LucideIcon; text: string; actionLabel?: string; onAction?: () => void;
}) {
    return (
        <div className="rounded-2xl border border-dashed border-gray-300 p-10 text-center">
            <Icon className="mx-auto h-8 w-8 text-gray-300" />
            <p className="mt-2 text-sm text-gray-500">{text}</p>
            {actionLabel && onAction && (
                <button onClick={onAction} className="mt-3 text-sm font-medium text-emerald-700 hover:text-emerald-900">{actionLabel}</button>
            )}
        </div>
    );
}

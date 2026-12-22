import type { ReactNode } from 'react';

/**
 * Shared dashboard card shell: white rounded box with an icon + title header,
 * an optional "Vaata kõiki" link on the right, and content below.
 */
export function DashCard({
                             icon,
                             iconBg,
                             title,
                             action,
                             children,
                         }: {
    icon: ReactNode;
    iconBg: string;
    title: string;
    action?: ReactNode;
    children: ReactNode;
}) {
    return (
        <div className="flex flex-col rounded-2xl border border-gray-200 bg-white p-5">
            <div className="mb-4 flex items-center justify-between">
                <h3 className="flex items-center gap-2.5 text-base font-semibold text-gray-900">
          <span className={`flex h-9 w-9 items-center justify-center rounded-lg ${iconBg}`}>
            {icon}
          </span>
                    {title}
                </h3>
                {action}
            </div>
            {children}
        </div>
    );
}

export function ViewAllLink({ label = 'Vaata kõiki' }: { label?: string }) {
    return (
        <button className="text-sm font-medium text-indigo-600 hover:text-indigo-700">
            {label}
        </button>
    );
}
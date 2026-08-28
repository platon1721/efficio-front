import type { FeedbackStatus } from '../../types/api';

const styles: Record<FeedbackStatus, string> = {
    New: 'bg-violet-50 text-violet-700 border-violet-200',
    Reviewed: 'bg-green-50 text-green-700 border-green-200',
    InProgress: 'bg-amber-50 text-amber-700 border-amber-200',
    Closed: 'bg-gray-100 text-gray-500 border-gray-200',
};

const labels: Record<FeedbackStatus, string> = {
    New: 'New',
    Reviewed: 'Reviewed',
    InProgress: 'In progress',
    Closed: 'Closed',
};

/**
 * Small status pill. Optional title (tooltip) surfaces who reviewed/closed and
 * when, so the list stays clean while the detail is a hover away.
 */
export function StatusBadge({
                                status,
                                title,
                            }: {
    status: FeedbackStatus;
    title?: string;
}) {
    return (
        <span
            title={title}
            className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-xs font-medium ${styles[status]}`}
        >
      <span className="h-1.5 w-1.5 rounded-full bg-current opacity-70" />
            {labels[status]}
    </span>
    );
}
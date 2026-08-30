import type { FeedbackStatus } from '../../types/api';
import { statusConfig } from './FeedbackStatusConfig';

/**
 * Small status pill. Colours come from the shared statusConfig so the badge,
 * card, and filters always agree. Optional title (tooltip) surfaces who
 * reviewed/closed and when.
 */
export function StatusBadge({
                                status,
                                title,
                            }: {
    status: FeedbackStatus;
    title?: string;
}) {
    const cfg = statusConfig[status];
    return (
        <span
            title={title}
            className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-xs font-medium ${cfg.bg} ${cfg.text} ${cfg.borderSoft}`}
        >
      <span className="h-1.5 w-1.5 rounded-full bg-current opacity-70" />
            {cfg.label}
    </span>
    );
}
import type { FeedbackStatus } from '../../types/api';
import { StatusPill } from '../ui';
import { statusConfig } from './FeedbackStatusConfig';

/** Feedback status pill: the shared StatusPill with feedback colours. */
export function StatusBadge({ status, title }: { status: FeedbackStatus; title?: string }) {
    return <span title={title}><StatusPill style={statusConfig[status]} /></span>;
}

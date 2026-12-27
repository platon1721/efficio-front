import { MessageSquare } from 'lucide-react';
import type { Feedback } from '../../types/api';
import { statusConfig } from '../feedbacks/FeedbackStatusConfig';
import { timeAgo } from '../../utils/timeAgo';
import { DashCard, DashRow, DashEmpty } from './DashCard';

/** The latest feedback in the company, newest first. */
export function RecentFeedbackCard({ items, loading, className }: { items: Feedback[]; loading?: boolean; className?: string }) {
    const recent = [...items].sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
    const newCount = items.filter((f) => f.status === 'New').length;
    return (
        <DashCard
            icon={MessageSquare}
            iconClass="bg-indigo-50 text-indigo-600"
            title="Recent feedback"
            count={newCount > 0 ? newCount : undefined}
            viewAll="/feedback"
            className={className}
        >
            {newCount > 0 && <p className="-mt-2 mb-3 text-xs text-gray-500">{newCount} new, not reviewed yet</p>}
            {loading ? <DashEmpty>Loading…</DashEmpty> : recent.length === 0 ? (
                <DashEmpty>No feedback yet.</DashEmpty>
            ) : (
                <div className="-mx-2.5 space-y-0.5">
                    {recent.slice(0, 5).map((f) => {
                        const cfg = statusConfig[f.status];
                        const Icon = cfg.icon;
                        return (
                            <DashRow key={f.id} to={`/feedback?open=${f.id}`}>
                                <span className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg ${cfg.bg}`}>
                                    <Icon className={`h-4 w-4 ${cfg.iconColor}`} />
                                </span>
                                <span className="min-w-0 flex-1">
                                    <span className="block truncate text-sm font-medium text-gray-900">{f.title}</span>
                                    <span className="block truncate text-xs text-gray-500">
                                        {f.authorName ?? 'Unknown'}{f.departments.length > 0 ? ` · about ${f.departments.map((d) => d.name).join(', ')}` : ''}
                                    </span>
                                </span>
                                <span className="shrink-0 text-xs text-gray-400">{timeAgo(f.createdAt)}</span>
                            </DashRow>
                        );
                    })}
                </div>
            )}
        </DashCard>
    );
}

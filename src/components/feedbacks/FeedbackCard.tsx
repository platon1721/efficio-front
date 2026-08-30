import { Building2, Tag, ChevronRight } from 'lucide-react';
import type { Feedback } from '../../types/api';
import { statusConfig } from './FeedbackStatusConfig';

/**
 * One feedback row in the list. Left: a colored status block (icon + label) and
 * an accent bar. Middle: title, snippet, department + tags. Right: author + time.
 */
export function FeedbackCard({
                                 feedback,
                                 timeAgo,
                                 onOpen,
                             }: {
    feedback: Feedback;
    timeAgo: (iso: string) => string;
    onOpen: () => void;
}) {
    const cfg = statusConfig[feedback.status];
    const Icon = cfg.icon;
    const initial = feedback.authorName?.charAt(0) ?? '?';

    return (
        <button
            onClick={onOpen}
            className={`group flex w-full items-stretch overflow-hidden rounded-2xl border-2 ${cfg.borderSoft} bg-white text-left transition hover:shadow-md`}
        >
            {/* Colored accent bar */}
            <div className={`w-1 shrink-0 ${cfg.bg} border-l-4 ${cfg.border}`} />

            {/* Status block */}
            <div className={`flex w-28 shrink-0 flex-col items-center justify-center gap-1.5 ${cfg.bg} py-5`}>
                <Icon className={`h-6 w-6 ${cfg.iconColor}`} />
                <span className={`text-xs font-semibold ${cfg.text}`}>{cfg.label}</span>
            </div>

            {/* Content */}
            <div className="min-w-0 flex-1 px-5 py-4">
                <h3 className="truncate text-base font-semibold text-gray-900">{feedback.title}</h3>
                <p className="mt-0.5 truncate text-sm text-gray-500">{feedback.body}</p>

                <div className="mt-2.5 flex flex-wrap items-center gap-1.5">
                    {feedback.departments.map((d) => (
                        <span key={d.departmentId} className="inline-flex items-center gap-1 rounded-md bg-blue-50 px-2 py-0.5 text-xs font-medium text-blue-700">
              <Building2 className="h-3 w-3" />
                            {d.name}
            </span>
                    ))}
                    {feedback.tags.map((t) => (
                        <span key={t} className="inline-flex items-center gap-1 rounded-md bg-gray-100 px-2 py-0.5 text-xs text-gray-600">
              <Tag className="h-3 w-3" />
                            {t}
            </span>
                    ))}
                </div>
            </div>

            {/* Author + time + chevron */}
            <div className="flex shrink-0 items-center gap-3 px-5">
                <div className="flex flex-col items-end">
                    <div className="flex items-center gap-2">
                        <span className="text-sm font-medium text-gray-900">{feedback.authorName ?? 'Unknown'}</span>
                        <span className="flex h-8 w-8 items-center justify-center rounded-full bg-gray-100 text-xs font-medium text-gray-600">
              {initial}
            </span>
                    </div>
                    <span className="mt-0.5 text-xs text-gray-400">{timeAgo(feedback.createdAt)}</span>
                </div>
                <ChevronRight className="h-5 w-5 text-gray-300 transition group-hover:text-gray-400" />
            </div>
        </button>
    );
}
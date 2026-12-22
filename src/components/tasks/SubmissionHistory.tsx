import { Send, CheckCircle2, RotateCcw, Clock } from 'lucide-react';
import type { TaskSubmission } from '../../types/api';
import { timeAgo } from '../../utils/timeAgo';

const decisionStyle = {
    NotRequired: { icon: CheckCircle2, ring: 'bg-green-50', color: 'text-green-600', label: 'completed it' },
    Pending: { icon: Clock, ring: 'bg-violet-50', color: 'text-violet-600', label: 'waiting for review' },
    Approved: { icon: CheckCircle2, ring: 'bg-green-50', color: 'text-green-600', label: 'approved' },
    Rejected: { icon: RotateCcw, ring: 'bg-rose-50', color: 'text-rose-600', label: 'sent back' },
} as const;

/** Every hand-in with its review decision, oldest first. */
export function SubmissionHistory({ submissions }: { submissions: TaskSubmission[] }) {
    if (submissions.length === 0) return null;

    return (
        <div className="border-t border-gray-100 pt-4">
            <h4 className="mb-3 text-sm font-semibold text-gray-900">Submissions</h4>
            <ol className="space-y-4">
                {submissions.map((s) => {
                    const d = decisionStyle[s.decision];
                    const Icon = d.icon;
                    return (
                        <li key={s.id} className="flex gap-3">
                            <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-indigo-50">
                                <Send className="h-3.5 w-3.5 text-indigo-600" />
                            </span>
                            <div className="min-w-0 flex-1 text-sm">
                                <p className="text-gray-700">
                                    <span className="font-semibold">{s.submittedByName ?? 'Someone'}</span> submitted
                                    <span className="ml-1.5 text-xs text-gray-400">{timeAgo(s.submittedAt)}</span>
                                </p>
                                {s.notes && <p className="mt-0.5 whitespace-pre-wrap text-gray-600">{s.notes}</p>}
                                {s.decision !== 'NotRequired' && (
                                    <div className={`mt-2 flex items-start gap-2 rounded-md ${d.ring} px-2.5 py-1.5`}>
                                        <Icon className={`mt-0.5 h-3.5 w-3.5 shrink-0 ${d.color}`} />
                                        <div className="text-xs text-gray-700">
                                            {s.decision === 'Pending'
                                                ? d.label
                                                : <><span className="font-semibold">{s.decidedByName ?? 'Reviewer'}</span> {d.label}</>}
                                            {s.decisionComment && <p className="mt-0.5 whitespace-pre-wrap text-gray-600">{s.decisionComment}</p>}
                                        </div>
                                    </div>
                                )}
                            </div>
                        </li>
                    );
                })}
            </ol>
        </div>
    );
}

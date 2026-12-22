import { Eye } from 'lucide-react';
import type { Task } from '../../types/api';
import { DashCard, DashEmpty } from './DashCard';
import { TaskRow } from './MyTasksCard';

/** Results other people submitted that the user has to approve or send back. */
export function ReviewCard({ tasks, userId, loading, className }: { tasks: Task[]; userId?: string; loading?: boolean; className?: string }) {
    const waiting = tasks.flatMap((t) => [t, ...t.subTasks])
        .filter((t) => t.status === 'WaitingForReview' && t.reviewer?.userId === userId);
    return (
        <DashCard icon={Eye} iconClass="bg-amber-50 text-amber-600" title="To review" count={waiting.length} viewAll="/tasks?scope=review&state=WaitingForReview" className={className}>
            {loading ? <DashEmpty>Loading…</DashEmpty> : waiting.length === 0 ? (
                <DashEmpty>No results waiting for you.</DashEmpty>
            ) : (
                <div className="-mx-2.5 space-y-0.5">
                    {waiting.slice(0, 5).map((t) => <TaskRow key={t.id} task={t} />)}
                </div>
            )}
        </DashCard>
    );
}

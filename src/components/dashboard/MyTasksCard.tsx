import { ClipboardList, Circle, CheckCircle2 } from 'lucide-react';
import { DashCard, ViewAllLink } from './DashCard';

type Priority = 'Kõrge' | 'Keskmine' | 'Madal';

interface Task {
    title: string;
    priority: Priority;
    due: string;
    done?: boolean;
    dueUrgent?: boolean;
}

const priorityStyles: Record<Priority, string> = {
    Kõrge: 'bg-red-50 text-red-600',
    Keskmine: 'bg-amber-50 text-amber-600',
    Madal: 'bg-green-50 text-green-600',
};

// Placeholder data — real tasks come from the Tasks module.
const tasks: Task[] = [
    { title: 'Kontrolli baari inventuuri', priority: 'Kõrge', due: 'Tähtaeg täna 12:00', dueUrgent: true },
    { title: 'Puhasta kohvimasin', priority: 'Keskmine', due: 'Tähtaeg täna 16:00', dueUrgent: true },
    { title: 'Koordineeri õhtuse vahetuse meeskonda', priority: 'Keskmine', due: 'K, 24. aug', done: true },
    { title: 'Uuenda kokteilimenüü', priority: 'Madal', due: 'L, 26. aug', done: true },
];

export function MyTasksCard() {
    return (
        <DashCard
            icon={<ClipboardList className="h-5 w-5 text-indigo-600" />}
            iconBg="bg-indigo-50"
            title="Minu ülesanded"
            action={<ViewAllLink />}
        >
            <div className="flex-1 space-y-3">
                {tasks.map((t, i) => (
                    <div key={i} className="flex items-start gap-3">
                        {t.done ? (
                            <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-green-500" />
                        ) : (
                            <Circle className="mt-0.5 h-4 w-4 shrink-0 text-gray-300" />
                        )}
                        <div className="flex-1">
                            <div className={`text-sm ${t.done ? 'text-gray-400 line-through' : 'text-gray-900'}`}>
                                {t.title}
                            </div>
                        </div>
                        <div className="flex flex-col items-end gap-1">
              <span className={`rounded px-1.5 py-0.5 text-[11px] font-medium ${priorityStyles[t.priority]}`}>
                {t.priority}
              </span>
                            <span className={`text-[11px] ${t.dueUrgent ? 'font-medium text-red-500' : 'text-gray-400'}`}>
                {t.due}
              </span>
                        </div>
                    </div>
                ))}
            </div>
            <div className="mt-4 border-t border-gray-50 pt-3">
                <ViewAllLink />
            </div>
        </DashCard>
    );
}
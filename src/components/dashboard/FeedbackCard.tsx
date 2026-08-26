import { MessageSquare } from 'lucide-react';
import { DashCard, ViewAllLink } from './DashCard';

interface Feedback {
    title: string;
    context: string;
    time: string;
}

// Placeholder data — real feedback comes from the Feedback module.
const items: Feedback[] = [
    { title: 'Kliendi tagasiside burgeri kohta', context: 'Catering', time: 'Täna, 10:15' },
    { title: 'Kookiportsjonid väikesed', context: 'Köök', time: 'Eile, 14:32' },
    { title: 'Jäätisekokteil liiga magus', context: 'Baar', time: '20. aug, 18:20' },
];

export function FeedbackCard() {
    return (
        <DashCard
            icon={<MessageSquare className="h-5 w-5 text-emerald-600" />}
            iconBg="bg-emerald-50"
            title="Minu viimased tagasiside"
            action={<ViewAllLink />}
        >
            <div className="flex-1 space-y-3">
                {items.map((f, i) => (
                    <div key={i} className="flex items-start gap-3 rounded-lg border border-gray-100 p-2.5">
            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-emerald-50">
              <MessageSquare className="h-4 w-4 text-emerald-600" />
            </span>
                        <div className="flex-1">
                            <div className="flex items-start justify-between gap-2">
                                <span className="text-sm font-medium text-gray-900">{f.title}</span>
                                <span className="shrink-0 text-[11px] text-gray-400">{f.time}</span>
                            </div>
                            <p className="mt-0.5 text-xs text-gray-500">{f.context}</p>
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
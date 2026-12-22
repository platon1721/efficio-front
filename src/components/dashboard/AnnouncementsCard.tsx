import { Bell } from 'lucide-react';
import { DashCard, ViewAllLink } from './DashCard';

interface Announcement {
    title: string;
    detail: string;
    time: string;
    tone: 'purple' | 'blue' | 'amber';
}

const dotColor: Record<Announcement['tone'], string> = {
    purple: 'bg-purple-500',
    blue: 'bg-blue-500',
    amber: 'bg-amber-500',
};

// Placeholder data — real announcements come from the Announcements module.
const items: Announcement[] = [
    { title: 'Uus kokteilimenüü alates 25. augustist', detail: 'Palun tutvuge uue menüüga.', time: 'Täna, 10:30', tone: 'purple' },
    { title: 'Kohvimasina hooldus', detail: 'Reedel, 23. august kell 09:00.', time: 'Täna, 09:15', tone: 'blue' },
    { title: 'Meeskonna koosolek', detail: 'Esmaspäeval, 26. august kell 10:00.', time: '21. aug, 18:22', tone: 'amber' },
];

export function AnnouncementsCard() {
    return (
        <DashCard
            icon={<Bell className="h-5 w-5 text-blue-600" />}
            iconBg="bg-blue-50"
            title="Teadaanded"
            action={<ViewAllLink />}
        >
            <div className="flex-1 space-y-3.5">
                {items.map((a, i) => (
                    <div key={i} className="flex items-start gap-3">
                        <span className={`mt-1.5 h-2 w-2 shrink-0 rounded-full ${dotColor[a.tone]}`} />
                        <div className="flex-1">
                            <div className="flex items-start justify-between gap-2">
                                <span className="text-sm font-medium text-gray-900">{a.title}</span>
                                <span className="shrink-0 text-[11px] text-gray-400">{a.time}</span>
                            </div>
                            <p className="mt-0.5 text-xs text-gray-500">{a.detail}</p>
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
import { PlusCircle, BellPlus, MessageSquarePlus, UserPlus, FilePlus, CalendarDays } from 'lucide-react';

interface QuickLink {
    icon: React.ReactNode;
    label: string;
}

const links: QuickLink[] = [
    { icon: <PlusCircle className="h-5 w-5" />, label: 'Lisa ülesanne' },
    { icon: <BellPlus className="h-5 w-5" />, label: 'Lisa teadaanne' },
    { icon: <MessageSquarePlus className="h-5 w-5" />, label: 'Lisa tagasiside' },
    { icon: <UserPlus className="h-5 w-5" />, label: 'Lisa töötaja' },
    { icon: <FilePlus className="h-5 w-5" />, label: 'Lisa dokument' },
    { icon: <CalendarDays className="h-5 w-5" />, label: 'Vaata graafikut' },
];

export function QuickLinksCard() {
    return (
        <div className="flex flex-col rounded-2xl border border-gray-200 bg-white p-5">
            <h3 className="mb-4 text-base font-semibold text-gray-900">Kiirlingid</h3>
            <div className="grid flex-1 grid-cols-3 gap-2.5">
                {links.map((l, i) => (
                    <button
                        key={i}
                        className="flex flex-col items-center justify-center gap-2 rounded-xl border border-gray-100 bg-gray-50/40 px-2 py-4 text-indigo-600 transition hover:border-indigo-200 hover:bg-indigo-50/40"
                    >
                        {l.icon}
                        <span className="text-xs font-medium text-gray-700">{l.label}</span>
                    </button>
                ))}
            </div>
        </div>
    );
}
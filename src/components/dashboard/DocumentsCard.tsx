import { FolderOpen, FileText } from 'lucide-react';
import { DashCard, ViewAllLink } from './DashCard';

interface Doc {
    name: string;
    context: string;
    date: string;
    color: string;
}

// Placeholder — real documents come from the Documents module.
const docs: Doc[] = [
    { name: 'Kokteilimenüü 2024.pdf', context: 'Baar', date: '18. aug', color: 'text-red-500' },
    { name: 'HACCP juhend.pdf', context: 'Üldine', date: '12. aug', color: 'text-red-500' },
    { name: 'Töötajate käsiraamat.pdf', context: 'Üldine', date: '05. aug', color: 'text-amber-500' },
    { name: 'Puhastusplaan.pdf', context: 'Üldine', date: '28. juuli', color: 'text-green-500' },
];

export function DocumentsCard() {
    return (
        <DashCard
            icon={<FolderOpen className="h-5 w-5 text-slate-600" />}
            iconBg="bg-slate-100"
            title="Dokumendid"
            action={<ViewAllLink />}
        >
            <div className="flex-1 space-y-1">
                {docs.map((d, i) => (
                    <div key={i} className="flex items-center gap-3 rounded-lg px-2 py-2 hover:bg-gray-50">
                        <FileText className={`h-4 w-4 shrink-0 ${d.color}`} />
                        <span className="flex-1 truncate text-sm text-gray-900">{d.name}</span>
                        <span className="shrink-0 text-xs text-gray-400">{d.context}</span>
                        <span className="w-14 shrink-0 text-right text-xs text-gray-400">{d.date}</span>
                    </div>
                ))}
            </div>
        </DashCard>
    );
}
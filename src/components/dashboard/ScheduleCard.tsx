import { CalendarClock } from 'lucide-react';
import { DashCard, ViewAllLink } from './DashCard';

// Placeholder — real shift data comes from the Schedule module.
const shift = {
    date: 'Täna, 22. august',
    time: '12:00 – 20:00',
    role: 'Baaritootaja',
    start: '12:00',
    end: '20:00',
    breakMin: '30 min',
};

export function ScheduleCard() {
    return (
        <DashCard
            icon={<CalendarClock className="h-5 w-5 text-indigo-600" />}
            iconBg="bg-indigo-50"
            title="Töögraafik"
            action={<ViewAllLink label="Vaata graafikut" />}
        >
            <div className="flex-1">
                <div className="rounded-xl border border-gray-100 bg-gray-50/60 p-4">
                    <div className="mb-2 flex items-center gap-2">
                        <span className="text-sm font-medium text-gray-700">{shift.date}</span>
                        <span className="rounded bg-indigo-600 px-1.5 py-0.5 text-[10px] font-semibold text-white">
              Täna
            </span>
                    </div>
                    <div className="flex items-center gap-2">
                        <span className="h-2 w-2 rounded-full bg-purple-500" />
                        <span className="text-lg font-bold text-gray-900">{shift.time}</span>
                    </div>
                    <p className="mt-1 text-sm text-gray-500">{shift.role}</p>
                </div>

                <div className="mt-4 grid grid-cols-3 gap-2 text-center">
                    <div>
                        <div className="text-xs text-gray-400">Vahetuse algus</div>
                        <div className="mt-0.5 text-sm font-semibold text-gray-900">{shift.start}</div>
                    </div>
                    <div>
                        <div className="text-xs text-gray-400">Vahetuse lõpp</div>
                        <div className="mt-0.5 text-sm font-semibold text-gray-900">{shift.end}</div>
                    </div>
                    <div>
                        <div className="text-xs text-gray-400">Paus</div>
                        <div className="mt-0.5 text-sm font-semibold text-gray-900">{shift.breakMin}</div>
                    </div>
                </div>
            </div>
        </DashCard>
    );
}
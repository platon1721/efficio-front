import { Calendar, CheckCircle2, Megaphone, Clock, Globe } from 'lucide-react';
import { useAccess } from '../../access/AccessProvider';

/**
 * Dashboard frame. Reacts to the active context:
 *  - All contexts  → global overview (view-only), aggregated placeholders
 *  - A department  → filtered to that context
 * Content is placeholder until the Schedule / Tasks / Announcements modules exist.
 */
export function DashboardPage() {
    const { context, isAllContexts, activeTenant, activeDepartment } = useAccess();

    const firstName = context?.user.email?.split('@')[0] ?? 'there';

    const days = [
        { day: 'MON', date: '17 Aug', shift: 'OFF', off: true },
        { day: 'TUE', date: '18 Aug', shift: '12:00 – 20:00', off: false },
        { day: 'WED', date: '19 Aug', shift: '14:00 – 22:00', off: false },
        { day: 'THU', date: '20 Aug', shift: '10:00 – 18:00', off: false, today: true },
        { day: 'FRI', date: '21 Aug', shift: 'OFF', off: true },
        { day: 'SAT', date: '22 Aug', shift: '16:00 – 00:00', off: false },
        { day: 'SUN', date: '23 Aug', shift: 'OFF', off: true },
    ];

    return (
        <div className="space-y-6">
            {/* Greeting */}
            <div>
                <div className="flex items-center gap-2">
                    <h1 className="text-2xl font-bold text-gray-900">
                        Good morning, {firstName}! 👋
                    </h1>
                </div>
                {isAllContexts ? (
                    <p className="mt-0.5 flex items-center gap-1.5 text-sm text-gray-500">
                        <Globe className="h-4 w-4" />
                        All contexts — overview across everything
                    </p>
                ) : (
                    activeDepartment && (
                        <p className="mt-0.5 text-sm text-gray-500">
                            {activeTenant?.name} · {activeDepartment.name} · {activeDepartment.roleName}
                        </p>
                    )
                )}
            </div>

            {/* Placeholder banner */}
            <div className="rounded-md border border-dashed border-amber-300 bg-amber-50 px-4 py-2 text-xs text-amber-700">
                Preview layout — Schedule, Tasks and Announcements are placeholders until those modules are built.
                {isAllContexts
                    ? ' In All contexts you see a read-only overview; pick a department to act.'
                    : ' In a department you can act according to your permissions there.'}
            </div>

            {/* Week strip (placeholder) */}
            <div className="grid grid-cols-7 gap-2">
                {days.map((d) => (
                    <div
                        key={d.day}
                        className={`rounded-lg border p-3 text-center ${
                            d.today ? 'border-blue-400 bg-blue-50/40' : 'border-gray-200 bg-white'
                        }`}
                    >
                        <div className="text-xs font-medium text-gray-500">{d.day}</div>
                        <div className="text-xs text-gray-400">{d.date}</div>
                        <div className={`mt-2 text-xs font-medium ${d.off ? 'text-gray-400' : 'text-green-600'}`}>
                            {d.shift}
                        </div>
                    </div>
                ))}
            </div>

            {/* Cards */}
            <div className="grid gap-4 sm:grid-cols-2">
                <PlaceholderCard
                    icon={<Calendar className="h-5 w-5 text-blue-600" />}
                    iconBg="bg-blue-50"
                    title="Today's shift"
                    big="10:00 – 18:00"
                    sub={isAllContexts ? 'Across all contexts' : activeDepartment?.name}
                    link="View full schedule"
                />
                <PlaceholderCard
                    icon={<CheckCircle2 className="h-5 w-5 text-green-600" />}
                    iconBg="bg-green-50"
                    title="My tasks"
                    big={isAllContexts ? '18 open tasks' : '6 open tasks'}
                    sub="1 due today"
                    link="View all tasks"
                />
            </div>

            {/* Announcements */}
            <div className="rounded-xl border border-gray-200 bg-white p-5">
                <div className="mb-3 flex items-center justify-between">
                    <h3 className="flex items-center gap-2 font-medium text-gray-900">
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-purple-50">
              <Megaphone className="h-4 w-4 text-purple-600" />
            </span>
                        Announcements
                    </h3>
                    <span className="text-sm font-medium text-purple-600">View all</span>
                </div>
                <div className="border-l-2 border-purple-200 pl-3">
                    <p className="text-sm font-medium text-gray-900">Placeholder announcement</p>
                    <p className="text-xs text-gray-500">
                        Real announcements will appear here once the module is built.
                    </p>
                    <p className="mt-1 flex items-center gap-1 text-xs text-gray-400">
                        <Clock className="h-3 w-3" /> 2 hours ago
                    </p>
                </div>
            </div>
        </div>
    );
}

function PlaceholderCard({
                             icon, iconBg, title, big, sub, link,
                         }: {
    icon: React.ReactNode;
    iconBg: string;
    title: string;
    big: string;
    sub?: string;
    link: string;
}) {
    return (
        <div className="rounded-xl border border-gray-200 bg-white p-5">
            <div className="flex items-start gap-3">
        <span className={`flex h-10 w-10 items-center justify-center rounded-lg ${iconBg}`}>
          {icon}
        </span>
                <div className="flex-1">
                    <p className="text-sm text-gray-500">{title}</p>
                    <p className="mt-0.5 text-xl font-bold text-gray-900">{big}</p>
                    {sub && <p className="text-sm text-gray-500">{sub}</p>}
                </div>
            </div>
            <p className="mt-4 text-sm font-medium text-blue-600">{link} →</p>
        </div>
    );
}
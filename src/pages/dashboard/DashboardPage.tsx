import { Lightbulb } from 'lucide-react';
import { useAccess } from '../../access/AccessProvider';
import { WeekStrip } from '../../components/dashboard/WeekStrip';
import { MyTasksCard } from '../../components/dashboard/MyTasksCard';
import { AnnouncementsCard } from '../../components/dashboard/AnnouncementsCard';
import { FeedbackCard } from '../../components/dashboard/FeedbackCard';
import { ScheduleCard } from '../../components/dashboard/ScheduleCard';
import { QuickLinksCard } from '../../components/dashboard/QuickLinksCard';
import { DocumentsCard } from '../../components/dashboard/DocumentsCard';

/**
 * Full employee dashboard. Composed from small card components, each holding
 * placeholder data until its module (Tasks, Announcements, Feedback, Schedule,
 * Documents) is built. Reacts to the active context for the greeting line.
 */
export function DashboardPage() {
    const { context, isAllContexts, activeTenant, activeDepartment } = useAccess();

    const firstName = context?.user.email?.split('@')[0] ?? 'there';

    return (
        <div className="space-y-6">
            {/* Greeting */}
            <div>
                <h1 className="text-2xl font-bold text-gray-900">Tere, {firstName}! 👋</h1>
                {isAllContexts ? (
                    <p className="mt-0.5 text-sm text-gray-500">Siin on ülevaade sinu tööpäevast.</p>
                ) : (
                    activeDepartment && (
                        <p className="mt-0.5 text-sm text-gray-500">
                            {activeTenant?.name} • {activeDepartment.name} • {activeDepartment.roleName}
                        </p>
                    )
                )}
            </div>

            {/* Placeholder notice */}
            <div className="rounded-md border border-dashed border-amber-300 bg-amber-50 px-4 py-2 text-xs text-amber-700">
                Eelvaate paigutus — Graafik, Ülesanded, Teadaanded, Tagasiside ja Dokumendid on kohatäited, kuni need moodulid on valmis.
            </div>

            {/* Week strip */}
            <div className="rounded-2xl border border-gray-200 bg-white p-5">
                <h3 className="mb-4 flex items-center gap-2.5 text-base font-semibold text-gray-900">
          <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-indigo-50">
            <svg className="h-5 w-5 text-indigo-600" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <rect x="3" y="4" width="18" height="18" rx="2" /><path d="M16 2v4M8 2v4M3 10h18" />
            </svg>
          </span>
                    7 päeva graafik
                </h3>
                <WeekStrip />
            </div>

            {/* Row 1: tasks / announcements / feedback */}
            <div className="grid gap-4 lg:grid-cols-3">
                <MyTasksCard />
                <AnnouncementsCard />
                <FeedbackCard />
            </div>

            {/* Row 2: schedule / quick links / documents */}
            <div className="grid gap-4 lg:grid-cols-3">
                <ScheduleCard />
                <QuickLinksCard />
                <DocumentsCard />
            </div>

            {/* Bottom encouragement bar */}
            <div className="flex items-center gap-2.5 rounded-2xl border border-indigo-100 bg-indigo-50/50 px-5 py-3.5">
                <Lightbulb className="h-5 w-5 text-indigo-500" />
                <span className="text-sm text-gray-700">
          Hea töö! Sul on täna <span className="font-semibold">2 ülesannet</span> ja vahetus algab <span className="font-semibold">12:00</span>.
        </span>
            </div>
        </div>
    );
}
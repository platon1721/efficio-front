import { useNavigate } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { LayoutDashboard, CalendarDays } from 'lucide-react';
import { useAccess } from '../../access/AccessProvider';
import { useAuth } from '../../auth/AuthProvider';
import { tasksApi } from '../../api/tasks';
import { feedbackApi } from '../../api/feedback';
import { PageHeader, StatTiles, EmptyState } from '../../components/ui';
import { taskFocusTiles } from '../../components/tasks/TaskFocus';
import { MyTasksCard } from '../../components/dashboard/MyTasksCard';
import { ReviewCard } from '../../components/dashboard/ReviewCard';
import { RecentFeedbackCard } from '../../components/dashboard/RecentFeedbackCard';
import { QuickLinksCard } from '../../components/dashboard/QuickLinksCard';
import { Permissions, canAnywhere } from '../../access/permissions';
import { Modules, hasModule } from '../../access/modules';
import { useWorkTenant } from '../../access/useWorkTenant';

function greeting(now = new Date()): string {
    const h = now.getHours();
    return h < 5 ? 'Good evening' : h < 12 ? 'Good morning' : h < 18 ? 'Good afternoon' : 'Good evening';
}

/**
 * Start page: what needs you today. Built only from modules that exist
 * (Tasks, Feedback); Schedule, Announcements and Documents join when built.
 */
export function DashboardPage() {
    const { context, activeDepartment, isAllContexts, hasPermission } = useAccess();
    const { user } = useAuth();
    const navigate = useNavigate();

    const tenant = useWorkTenant();
    const tenantId = tenant?.tenantId;
    const hasTasks = hasModule(tenant, Modules.tasks);
    const hasFeedback = hasModule(tenant, Modules.feedback);

    const { data: tasks = [], isLoading: tasksLoading } = useQuery({
        queryKey: ['tasks', tenantId],
        queryFn: () => tasksApi.getByTenant(tenantId!),
        enabled: hasTasks,
    });
    const { data: feedback = [], isLoading: feedbackLoading } = useQuery({
        queryKey: ['feedback', tenantId],
        queryFn: () => feedbackApi.getByTenant(tenantId!),
        enabled: hasFeedback,
    });

    const name = user?.firstName || context?.user.email?.split('@')[0] || 'there';
    const today = new Date().toLocaleDateString(undefined, { weekday: 'long', day: 'numeric', month: 'long' });
    const where = tenant ? ` · ${tenant.name}${isAllContexts ? ' · all departments' : activeDepartment ? ` · ${activeDepartment.name}` : ''}` : '';

    return (
        <div className="space-y-6">
            <PageHeader icon={LayoutDashboard} tone="emerald" title={`${greeting()}, ${name}`} subtitle={`${today}${where}`} subtitleIcon={CalendarDays} />

            {!tenantId ? (
                <EmptyState icon={LayoutDashboard} text="You don't belong to a department yet. Your tasks and feedback show up here once you do." />
            ) : (
                <>
                    {hasTasks && <StatTiles items={taskFocusTiles(tasks, user?.id, (scope, state) => navigate(`/tasks?scope=${scope}&state=${state}`))} />}

                    <div className="grid gap-4 lg:grid-cols-3">
                        {hasTasks && <MyTasksCard tasks={tasks} userId={user?.id} loading={tasksLoading} className="lg:col-span-2" />}
                        <QuickLinksCard
                            tenantId={tenantId}
                            canAddTask={canAnywhere(tenant, Permissions.tasks.create)}
                            canAddFeedback={!!activeDepartment && hasPermission(Permissions.feedback.create)}
                        />
                        {hasFeedback && <RecentFeedbackCard items={feedback} loading={feedbackLoading} className="lg:col-span-2" />}
                        {hasTasks && <ReviewCard tasks={tasks} userId={user?.id} loading={tasksLoading} />}
                    </div>
                </>
            )}
        </div>
    );
}

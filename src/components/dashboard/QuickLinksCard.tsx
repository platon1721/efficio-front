import { Link } from 'react-router-dom';
import { ListPlus, MessageSquarePlus, Users, Building2, Zap, type LucideIcon } from 'lucide-react';
import type { MyTenant } from '../../types/api';
import { DashCard } from './DashCard';

interface QuickLink {
    icon: LucideIcon;
    label: string;
    to: string;
}

/** Shortcuts to the things people start most often. */
export function QuickLinksCard({ tenant, canAddTask, canAddFeedback, className }: { tenant: MyTenant; canAddTask: boolean; canAddFeedback: boolean; className?: string }) {
    const links: QuickLink[] = [
        ...(canAddTask ? [{ icon: ListPlus, label: 'Add task', to: '/tasks?new=1' }] : []),
        ...(canAddFeedback ? [{ icon: MessageSquarePlus, label: 'Add feedback', to: '/feedback?new=1' }] : []),
        ...(tenant.access.members ? [{ icon: Users, label: 'Members', to: `/tenants/${tenant.tenantId}/members` }] : []),
        ...(tenant.access.departments ? [{ icon: Building2, label: 'Departments', to: `/tenants/${tenant.tenantId}/departments` }] : []),
    ];
    if (links.length === 0) return null;
    return (
        <DashCard icon={Zap} iconClass="bg-sky-50 text-sky-600" title="Quick links" className={className}>
            <div className="grid grid-cols-2 gap-2.5">
                {links.map((l) => {
                    const Icon = l.icon;
                    return (
                        <Link
                            key={l.label}
                            to={l.to}
                            className="flex flex-col items-center justify-center gap-2 rounded-xl border border-gray-100 bg-gray-50/60 px-2 py-4 text-emerald-700 transition hover:border-emerald-200 hover:bg-emerald-50/50"
                        >
                            <Icon className="h-5 w-5" />
                            <span className="text-xs font-medium text-gray-700">{l.label}</span>
                        </Link>
                    );
                })}
            </div>
        </DashCard>
    );
}

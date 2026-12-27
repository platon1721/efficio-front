import { Building2 } from 'lucide-react';
import { Navigate } from 'react-router-dom';
import { useAccess } from '../../access/AccessProvider';
import { managedCompanies } from '../../access/companyAccess';
import { SectionCard } from '../../components/detail';

/** The companies the user has something to manage in. With just one there is nothing to choose, so it opens straight away. */
export function TenantsPage() {
    const { context, isLoading } = useAccess();
    const tenants = managedCompanies(context?.tenants);

    if (isLoading) return <p className="text-sm text-gray-500">Loading...</p>;
    if (tenants.length === 1) return <Navigate to={`/tenants/${tenants[0].tenantId}`} replace />;

    return (
        <div className="space-y-6">
            <div>
                <h1 className="text-2xl font-bold text-gray-900">Companies</h1>
                <p className="text-sm text-gray-500">Where you have something to manage</p>
            </div>

            {tenants.length === 0 ? (
                <p className="text-sm text-gray-500">You don't have a company to manage. Invitations show up on the Invitations page.</p>
            ) : (
                <div className="grid gap-3 sm:grid-cols-2">
                    {tenants.map((t) => (
                        <SectionCard
                            key={t.tenantId}
                            to={`/tenants/${t.tenantId}`}
                            icon={<Building2 className="h-5 w-5 text-brand-600" />}
                            title={t.name}
                            description={t.workDepartments.map((d) => `${d.name} · ${d.roleName}`).join(', ') || 'No department yet'}
                        />
                    ))}
                </div>
            )}
        </div>
    );
}

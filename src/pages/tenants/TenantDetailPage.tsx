import { useParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { Network, Users } from 'lucide-react';
import { tenantsApi } from '../../api/tenants';
import { departmentsApi, departmentTypesApi } from '../../api/departments';
import { modulesApi } from '../../api/security';
import { Breadcrumb, DetailHeader, StatCard, SectionCard } from '../../components/detail';

/** A company as its own people see it. Platform admins manage tenants under /platform. */
export function TenantDetailPage() {
    const { tenantId } = useParams<{ tenantId: string }>();

    const { data: tenant, isLoading } = useQuery({
        queryKey: ['tenant', tenantId],
        queryFn: () => tenantsApi.getById(tenantId!),
        enabled: !!tenantId,
    });

    const { data: departments } = useQuery({
        queryKey: ['departments', tenantId],
        queryFn: () => departmentsApi.getAll(tenantId!),
        enabled: !!tenantId,
    });

    const { data: types } = useQuery({
        queryKey: ['department-types', tenantId],
        queryFn: () => departmentTypesApi.getAll(tenantId!),
        enabled: !!tenantId,
    });

    const { data: modules = [] } = useQuery({ queryKey: ['modules'], queryFn: modulesApi.getAll });

    if (isLoading) return <p className="text-sm text-gray-500">Loading...</p>;
    if (!tenant) return <p className="text-sm text-gray-500">Company not found.</p>;

    const moduleNames = modules.filter((m) => !m.isMain && tenant.modules.includes(m.code)).map((m) => m.name).sort();

    return (
        <div className="space-y-7">
            <Breadcrumb items={[{ label: 'Companies', to: '/tenants' }, { label: tenant.name }]} />

            <DetailHeader
                initials={tenant.name.slice(0, 2).toUpperCase()}
                title={tenant.name}
                subtitle={`${tenant.code} · ${tenant.defaultLocale}`}
            />

            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
                <StatCard label="Departments" value={departments?.length ?? '—'} />
                <StatCard label="Department types" value={types?.length ?? '—'} />
                <StatCard label="Modules" value={moduleNames.join(', ') || '—'} />
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
                <SectionCard
                    to={`/tenants/${tenantId}/departments`}
                    icon={<Network className="h-5 w-5 text-brand-600" />}
                    title="Departments"
                    description="The org structure, department types, and the roles in each department."
                />
                <SectionCard
                    to={`/tenants/${tenantId}/members`}
                    icon={<Users className="h-5 w-5 text-brand-600" />}
                    title="Members"
                    description="People in the company and the roles they have."
                />
            </div>
        </div>
    );
}

import { useParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { tenantsApi } from '../../api/tenants';
import { departmentsApi } from '../../api/departments';
import { Breadcrumb } from '../../components/detail';
import { DepartmentMembersSection } from './DepartmentMembersSection';

export function DepartmentMembersPage() {
    const { tenantId, departmentId } = useParams<{ tenantId: string; departmentId: string }>();

    const { data: tenant } = useQuery({
        queryKey: ['tenant', tenantId],
        queryFn: () => tenantsApi.getById(tenantId!),
        enabled: !!tenantId,
    });

    const { data: department } = useQuery({
        queryKey: ['department', departmentId],
        queryFn: () => departmentsApi.getById(tenantId!, departmentId!),
        enabled: !!tenantId && !!departmentId,
    });

    return (
        <div className="space-y-6">
            <Breadcrumb
                items={[
                    { label: 'Companies', to: '/tenants' },
                    { label: tenant?.name ?? '...', to: `/tenants/${tenantId}` },
                    { label: 'Departments', to: `/tenants/${tenantId}/departments` },
                    { label: department?.name ?? '...', to: `/tenants/${tenantId}/departments/${departmentId}` },
                    { label: 'Members' },
                ]}
            />

            <div>
                <h1 className="text-2xl font-bold text-gray-900">Members</h1>
                <p className="text-sm text-gray-500">
                    People working in {department?.name ?? 'this department'} and their roles
                </p>
            </div>

            <DepartmentMembersSection tenantId={tenantId!} departmentId={departmentId!} />
        </div>
    );
}
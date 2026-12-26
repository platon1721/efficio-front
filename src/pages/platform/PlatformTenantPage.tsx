import { useNavigate, useParams } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Building2, Pause, Play, Trash2 } from 'lucide-react';
import { toast } from 'sonner';
import { tenantsApi } from '../../api/tenants';
import { getApiError } from '../../api/client';
import { Breadcrumb, DetailHeader, SectionCard } from '../../components/detail';
import { TenantModulesCard } from './TenantModulesCard';

/** One company from the platform's side: modules, suspending and deleting. */
export function PlatformTenantPage() {
    const { tenantId } = useParams<{ tenantId: string }>();
    const navigate = useNavigate();
    const queryClient = useQueryClient();

    const { data: tenant, isLoading } = useQuery({
        queryKey: ['tenant', tenantId],
        queryFn: () => tenantsApi.getById(tenantId!),
        enabled: !!tenantId,
    });

    const refresh = () => {
        for (const key of [['tenant', tenantId], ['tenants'], ['my-context']]) queryClient.invalidateQueries({ queryKey: key });
    };

    const setActive = useMutation({
        mutationFn: (active: boolean) => (active ? tenantsApi.activate(tenantId!) : tenantsApi.suspend(tenantId!)),
        onSuccess: (t) => { toast.success(t.status === 'Active' ? 'Tenant activated' : 'Tenant suspended'); refresh(); },
        onError: (error) => toast.error(getApiError(error).detail ?? 'Failed'),
    });

    const remove = useMutation({
        mutationFn: () => tenantsApi.delete(tenantId!),
        onSuccess: () => { toast.success('Tenant deleted'); refresh(); navigate('/platform/tenants'); },
        onError: (error) => toast.error(getApiError(error).detail ?? 'Failed to delete'),
    });

    if (isLoading) return <p className="text-sm text-gray-500">Loading...</p>;
    if (!tenant) return <p className="text-sm text-gray-500">Tenant not found.</p>;

    const active = tenant.status === 'Active';
    const StatusIcon = active ? Pause : Play;

    return (
        <div className="space-y-7">
            <Breadcrumb items={[{ label: 'Tenants', to: '/platform/tenants' }, { label: tenant.name }]} />

            <DetailHeader
                initials={tenant.name.slice(0, 2).toUpperCase()}
                title={tenant.name}
                subtitle={`${tenant.code} · ${tenant.defaultLocale}`}
                badge={{ label: active ? 'Active' : 'Suspended', tone: active ? 'success' : 'neutral' }}
                actions={
                    <>
                        <button
                            disabled={setActive.isPending}
                            onClick={() => {
                                if (active && !confirm(`Suspend "${tenant.name}"? Its people can't use it until you activate it again.`)) return;
                                setActive.mutate(!active);
                            }}
                            className="inline-flex items-center gap-1.5 rounded-md border border-gray-300 px-3 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50 disabled:opacity-50"
                        >
                            <StatusIcon className="h-4 w-4" />
                            {active ? 'Suspend' : 'Activate'}
                        </button>
                        <button
                            disabled={remove.isPending}
                            onClick={() => { if (confirm(`Delete tenant "${tenant.name}"? This cannot be undone.`)) remove.mutate(); }}
                            className="inline-flex items-center gap-1.5 rounded-md border border-red-200 px-3 py-2 text-sm font-medium text-red-600 hover:bg-red-50 disabled:opacity-50"
                        >
                            <Trash2 className="h-4 w-4" />
                            Delete
                        </button>
                    </>
                }
            />

            <TenantModulesCard tenantId={tenant.id} />

            <SectionCard
                to={`/tenants/${tenant.id}`}
                icon={<Building2 className="h-5 w-5 text-brand-600" />}
                title="Open the company"
                description="Its departments, members and roles, as its own people see them."
            />
        </div>
    );
}

import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { ChevronRight, Plus } from 'lucide-react';
import { tenantsApi } from '../../api/tenants';
import { modulesApi } from '../../api/security';
import { TenantStatusBadge } from '../../components/platform/TenantStatusBadge';
import { CreateTenantForm } from './CreateTenantForm';

/** Every company on the platform, suspended ones too. */
export function PlatformTenantsPage() {
    const [showCreate, setShowCreate] = useState(false);
    const navigate = useNavigate();
    const queryClient = useQueryClient();

    const { data: tenants = [], isLoading } = useQuery({ queryKey: ['tenants'], queryFn: tenantsApi.getAll });
    const { data: modules = [] } = useQuery({ queryKey: ['modules'], queryFn: modulesApi.getAll });
    const optional = modules.filter((m) => !m.isMain);

    return (
        <div className="space-y-6">
            <div className="flex items-center justify-between">
                <div>
                    <h1 className="text-2xl font-bold text-gray-900">Tenants</h1>
                    <p className="text-sm text-gray-500">Companies on the platform and their modules</p>
                </div>
                <button
                    onClick={() => setShowCreate(true)}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-brand-gradient px-3 py-2 text-sm font-medium text-white hover:brightness-110"
                >
                    <Plus className="h-4 w-4" />
                    Create tenant
                </button>
            </div>

            {showCreate && (
                <CreateTenantForm
                    onClose={() => setShowCreate(false)}
                    onCreated={(id) => {
                        queryClient.invalidateQueries({ queryKey: ['tenants'] });
                        // The admin may have made themselves the owner.
                        queryClient.invalidateQueries({ queryKey: ['my-context'] });
                        navigate(`/platform/tenants/${id}`);
                    }}
                />
            )}

            {isLoading ? (
                <p className="text-sm text-gray-500">Loading...</p>
            ) : tenants.length > 0 ? (
                <div className="overflow-hidden rounded-lg border border-gray-200 bg-white">
                    <table className="min-w-full divide-y divide-gray-200">
                        <thead className="bg-gray-50">
                        <tr>
                            {['Name', 'Code', 'Modules', 'Status'].map((h) => (
                                <th key={h} className="px-5 py-3 text-left text-xs font-medium uppercase text-gray-500">{h}</th>
                            ))}
                            <th className="px-5 py-3"></th>
                        </tr>
                        </thead>
                        <tbody className="divide-y divide-gray-100">
                        {tenants.map((tenant) => (
                            <tr
                                key={tenant.id}
                                onClick={() => navigate(`/platform/tenants/${tenant.id}`)}
                                className="cursor-pointer hover:bg-gray-50"
                            >
                                <td className="px-5 py-3.5 text-sm font-medium text-gray-900">{tenant.name}</td>
                                <td className="px-5 py-3.5 text-sm text-gray-500">{tenant.code}</td>
                                <td className="px-5 py-3.5 text-sm text-gray-500">
                                    {optional.filter((m) => tenant.modules.includes(m.code)).map((m) => m.name).join(', ') || '—'}
                                </td>
                                <td className="px-5 py-3.5"><TenantStatusBadge status={tenant.status} /></td>
                                <td className="px-5 py-3.5 text-right">
                                    <ChevronRight className="ml-auto h-4 w-4 text-gray-400" />
                                </td>
                            </tr>
                        ))}
                        </tbody>
                    </table>
                </div>
            ) : (
                <p className="text-sm text-gray-500">No tenants yet.</p>
            )}
        </div>
    );
}

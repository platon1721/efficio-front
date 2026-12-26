import { useQuery } from '@tanstack/react-query';
import { permissionsApi } from '../../api/security';

/** What roles can give. The list is defined in the backend code, so there is nothing to edit here. */
export function PermissionsPage() {
    const { data: permissions, isLoading } = useQuery({
        queryKey: ['permissions'],
        queryFn: permissionsApi.getAll,
    });

    return (
        <div className="space-y-6">
            <div>
                <h1 className="text-2xl font-bold text-gray-900">Permissions</h1>
                <p className="text-sm text-gray-500">
                    Everything a role can allow. Defined in code; roles choose from this list.
                </p>
            </div>

            {isLoading ? (
                <p className="text-sm text-gray-500">Loading...</p>
            ) : permissions && permissions.length > 0 ? (
                <div className="overflow-hidden rounded-lg border border-gray-200 bg-white">
                    <table className="min-w-full divide-y divide-gray-200">
                        <thead className="bg-gray-50">
                        <tr>
                            <th className="px-5 py-3 text-left text-xs font-medium uppercase text-gray-500">Key</th>
                            <th className="px-5 py-3 text-left text-xs font-medium uppercase text-gray-500">Name</th>
                            <th className="px-5 py-3 text-left text-xs font-medium uppercase text-gray-500">Module</th>
                            <th className="px-5 py-3 text-left text-xs font-medium uppercase text-gray-500">Status</th>
                        </tr>
                        </thead>
                        <tbody className="divide-y divide-gray-100">
                        {permissions.map((perm) => (
                            <tr key={perm.id} className="hover:bg-gray-50">
                                <td className="px-5 py-3 text-sm font-mono text-gray-900">{perm.key}</td>
                                <td className="px-5 py-3 text-sm text-gray-900">{perm.name ?? '—'}</td>
                                <td className="px-5 py-3">
                    <span className="inline-flex rounded-full bg-brand-50 px-2 py-0.5 text-xs font-medium text-brand-700">
                      {perm.moduleName ?? '—'}
                    </span>
                                </td>
                                <td className="px-5 py-3">
                    <span className={`inline-flex rounded-full px-2 py-0.5 text-xs font-medium ${perm.isActive ? 'bg-green-50 text-green-700' : 'bg-gray-100 text-gray-600'}`}>
                      {perm.isActive ? 'Active' : 'Inactive'}
                    </span>
                                </td>
                            </tr>
                        ))}
                        </tbody>
                    </table>
                </div>
            ) : (
                <p className="text-sm text-gray-500">No permissions yet.</p>
            )}
        </div>
    );
}

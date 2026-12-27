import { useQuery } from '@tanstack/react-query';
import { splitPermissions } from '../../access/permissionSections';
import { permissionsApi } from '../../api/security';

/** What roles can give, by topic. The list is defined in the backend code, so there is nothing to edit here. */
export function PermissionsPage() {
    const { data: permissions = [], isLoading } = useQuery({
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
            ) : permissions.length === 0 ? (
                <p className="text-sm text-gray-500">No permissions yet.</p>
            ) : (
                splitPermissions(permissions).map(({ title, description, sections }) => (
                    <div key={title} className="space-y-3">
                        <div>
                            <h2 className="text-lg font-medium text-gray-900">{title}</h2>
                            <p className="text-sm text-gray-500">{description}</p>
                        </div>
                        <div className="grid items-start gap-4 lg:grid-cols-2">
                            {sections.map(({ key, name, icon: Icon, permissions: items }) => (
                                <section key={key} className="overflow-hidden rounded-lg border border-gray-200 bg-white">
                                    <h3 className="flex items-center gap-2.5 border-b border-gray-100 bg-gray-50 px-5 py-3 font-medium text-gray-900">
                                        <Icon className="h-4 w-4 text-brand-600" />
                                        {name}
                                        <span className="text-sm font-normal text-gray-400">{items.length}</span>
                                    </h3>
                                    <ul className="divide-y divide-gray-100">
                                        {items.map((perm) => (
                                            <li key={perm.id} className="flex items-center gap-3 px-5 py-3">
                                                <div className="min-w-0 flex-1">
                                                    <p className="text-sm text-gray-900">{perm.name ?? perm.key}</p>
                                                    <p className="font-mono text-xs text-gray-400">{perm.key}</p>
                                                </div>
                                                {!perm.isActive && (
                                                    <span className="rounded-full bg-gray-100 px-2 py-0.5 text-xs font-medium text-gray-600">
                                                        Inactive
                                                    </span>
                                                )}
                                            </li>
                                        ))}
                                    </ul>
                                </section>
                            ))}
                        </div>
                    </div>
                ))
            )}
        </div>
    );
}

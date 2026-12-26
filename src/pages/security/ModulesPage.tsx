import { useQuery } from '@tanstack/react-query';
import { Boxes } from 'lucide-react';
import { modulesApi } from '../../api/security';

/** What a company can have. The list is defined in the backend code; which company has what is set on its page. */
export function ModulesPage() {
    const { data: modules = [], isLoading } = useQuery({
        queryKey: ['modules'],
        queryFn: modulesApi.getAll,
    });

    return (
        <div className="space-y-6">
            <div>
                <h1 className="text-2xl font-bold text-gray-900">Modules</h1>
                <p className="text-sm text-gray-500">
                    What a company can have. Defined in code; switch them on and off on the tenant's page.
                </p>
            </div>

            {isLoading ? (
                <p className="text-sm text-gray-500">Loading...</p>
            ) : (
                <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                    {[...modules].sort((a, b) => Number(b.isMain) - Number(a.isMain) || a.name.localeCompare(b.name)).map((m) => (
                        <section key={m.id} className="rounded-lg border border-gray-200 bg-white p-5">
                            <div className="flex items-center gap-2.5">
                                <Boxes className="h-5 w-5 text-brand-600" />
                                <h2 className="flex-1 font-medium text-gray-900">{m.name}</h2>
                                {m.isMain && (
                                    <span className="rounded-full bg-brand-50 px-2 py-0.5 text-xs font-medium text-brand-700">Always on</span>
                                )}
                            </div>
                            <p className="mt-2 text-sm text-gray-500">{m.description}</p>
                            <p className="mt-3 font-mono text-xs text-gray-400">{m.code}</p>
                        </section>
                    ))}
                </div>
            )}
        </div>
    );
}

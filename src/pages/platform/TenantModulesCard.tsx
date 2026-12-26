import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { modulesApi } from '../../api/security';
import { tenantsApi } from '../../api/tenants';
import { getApiError } from '../../api/client';

const pad = (n: number) => String(n).padStart(2, '0');
/** The last day a module works, as a date input value in local time. */
const toDay = (iso: string) => {
    const d = new Date(iso);
    return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
};
const endOfDay = (day: string) => new Date(`${day}T23:59:59`).toISOString();

/** Which modules a company has, with switches and an optional last day. */
export function TenantModulesCard({ tenantId }: { tenantId: string }) {
    const queryClient = useQueryClient();
    const { data: modules = [] } = useQuery({ queryKey: ['modules'], queryFn: modulesApi.getAll });
    const { data: assigned } = useQuery({
        queryKey: ['tenant-modules', tenantId],
        queryFn: () => tenantsApi.getModules(tenantId),
    });

    const change = useMutation({
        mutationFn: async ({ code, on, expiresAt = null }: { code: string; on: boolean; expiresAt?: string | null }) => {
            if (on) await tenantsApi.setModule(tenantId, code, expiresAt);
            else await tenantsApi.removeModule(tenantId, code);
        },
        onError: (error) => toast.error(getApiError(error).detail ?? 'Failed'),
        onSettled: () => {
            for (const key of [['tenant-modules', tenantId], ['tenant', tenantId], ['tenants'], ['my-context'], ['my-permissions']])
                queryClient.invalidateQueries({ queryKey: key });
        },
    });

    return (
        <section className="overflow-hidden rounded-lg border border-gray-200 bg-white">
            <h2 className="border-b border-gray-100 bg-gray-50 px-5 py-3 font-medium text-gray-900">Modules</h2>
            <ul className="divide-y divide-gray-100">
                {[...modules].sort((a, b) => Number(b.isMain) - Number(a.isMain) || a.name.localeCompare(b.name)).map((m) => {
                    const current = assigned?.find((a) => a.moduleCode === m.code);
                    const expired = !!current?.expiresAt && new Date(current.expiresAt) <= new Date();
                    const on = m.isMain || (!!current && !expired);
                    return (
                        <li key={m.code} className="flex flex-wrap items-center gap-x-4 gap-y-2 px-5 py-3.5">
                            <div className="min-w-0 flex-1">
                                <p className="text-sm font-medium text-gray-900">{m.name}</p>
                                <p className="text-sm text-gray-500">{m.description}</p>
                                {expired && <p className="text-xs text-amber-700">Ended {toDay(current!.expiresAt!)}</p>}
                            </div>
                            {m.isMain ? (
                                <span className="text-xs font-medium text-gray-500">Always on</span>
                            ) : (
                                <>
                                    {on && (
                                        <label className="flex items-center gap-2 text-xs text-gray-500">
                                            Last day
                                            <input
                                                type="date"
                                                key={current?.expiresAt ?? 'none'}
                                                defaultValue={current?.expiresAt ? toDay(current.expiresAt) : ''}
                                                min={toDay(new Date().toISOString())}
                                                disabled={change.isPending}
                                                onBlur={(e) => {
                                                    const day = e.target.value;
                                                    if (day === (current?.expiresAt ? toDay(current.expiresAt) : '')) return;
                                                    change.mutate({ code: m.code, on: true, expiresAt: day ? endOfDay(day) : null });
                                                }}
                                                className="rounded-lg border border-gray-300 px-2 py-1 text-xs"
                                            />
                                        </label>
                                    )}
                                    <button
                                        role="switch"
                                        aria-checked={on}
                                        aria-label={`${m.name} module`}
                                        disabled={!assigned || change.isPending}
                                        onClick={() => {
                                            if (on && !confirm(`Switch ${m.name} off? People lose access to it; the data stays.`)) return;
                                            change.mutate({ code: m.code, on: !on });
                                        }}
                                        className={`relative h-6 w-11 shrink-0 rounded-full transition disabled:opacity-50 ${on ? 'bg-brand-600' : 'bg-gray-300'}`}
                                    >
                                        <span className={`absolute left-0.5 top-0.5 h-5 w-5 rounded-full bg-white shadow transition ${on ? 'translate-x-5' : ''}`} />
                                    </button>
                                </>
                            )}
                        </li>
                    );
                })}
            </ul>
        </section>
    );
}

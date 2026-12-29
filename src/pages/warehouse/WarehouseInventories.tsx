import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { ChevronRight, ClipboardList, Lock, Plus } from 'lucide-react';
import { warehousesApi } from '../../api/warehouses';
import { StartInventoryDialog } from '../../components/inventory/StartInventoryDialog';
import { EmptyState, PrimaryButton } from '../../components/ui';
import type { Warehouse } from '../../types/api';
import { formatDateTime } from '../../utils/dateTime';

/** The inventories of a warehouse, the open one first. */
export function WarehouseInventories({ tenantId, warehouse }: { tenantId: string; warehouse: Warehouse }) {
    const navigate = useNavigate();
    const [starting, setStarting] = useState(false);
    const { data: inventories = [], isLoading, isError } = useQuery({
        queryKey: ['inventories', tenantId, warehouse.id],
        queryFn: () => warehousesApi.getInventories(tenantId, warehouse.id),
    });

    // To count others together with it.
    const { data: warehouses = [warehouse] } = useQuery({
        queryKey: ['warehouses', tenantId],
        queryFn: () => warehousesApi.getAll(tenantId),
    });

    if (isLoading) return <p className="text-sm text-gray-500">Loading…</p>;
    if (isError) return <EmptyState icon={ClipboardList} text="Couldn't load the inventories. Try again in a moment." />;

    const hasOpen = inventories.some((i) => !i.isCompleted);
    return (
        <div className="space-y-5">
            {warehouse.canManage && !hasOpen && (
                <PrimaryButton icon={Plus} onClick={() => setStarting(true)}>Start inventory</PrimaryButton>
            )}

            {inventories.length === 0 ? (
                <EmptyState icon={ClipboardList} text={warehouse.canManage ? 'No inventories yet.' : 'No inventories you help with.'} />
            ) : (
                <ul className="divide-y divide-gray-100 overflow-hidden rounded-2xl border border-gray-200 bg-white">
                    {inventories.map((i) => (
                        <li key={i.id}>
                            <button onClick={() => navigate(`/inventories/${tenantId}/${i.id}`)} className="flex w-full items-center gap-4 px-4 py-3.5 text-left hover:bg-gray-50 focus-visible:bg-gray-50 focus-visible:outline-none">
                                <span className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${i.isCompleted ? 'bg-gray-100 text-gray-500' : 'bg-emerald-50 text-emerald-700'}`}>
                                    {i.isCompleted ? <Lock className="h-4 w-4" /> : <ClipboardList className="h-5 w-5" />}
                                </span>
                                <span className="min-w-0 flex-1">
                                    <span className="block truncate font-medium text-gray-900">{i.number}{(i.shared?.name ?? i.name) && ` · ${i.shared?.name ?? i.name}`}{i.comment && ` · ${i.comment}`}</span>
                                    <span className="block truncate text-sm text-gray-500">
                                        {i.isCompleted ? `Completed ${formatDateTime(i.completedAt)}` : `Open since ${formatDateTime(i.startedAt)}`} · {i.countedProducts} counted
                                    </span>
                                </span>
                                <ChevronRight className="h-4 w-4 shrink-0 text-gray-300" />
                            </button>
                        </li>
                    ))}
                </ul>
            )}

            {starting && <StartInventoryDialog tenantId={tenantId} warehouses={warehouses} suggested={[warehouse.id]} onClose={() => setStarting(false)} />}
        </div>
    );
}

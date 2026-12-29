import { useState } from 'react';
import { Link, Navigate } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { ChevronRight, ClipboardList, Lock, Plus } from 'lucide-react';
import { useWarehouseAccess } from '../../access/useWarehouseAccess';
import { inventoriesApi, warehousesApi } from '../../api/warehouses';
import { StartInventoryDialog } from '../../components/inventory/StartInventoryDialog';
import { EmptyState, PrimaryButton } from '../../components/ui';
import type { InventoryListItem } from '../../types/api';
import { formatDateTime } from '../../utils/dateTime';

/** All inventories of the company the user runs or helps with, and where several warehouses are started together. */
export function InventoriesPage() {
    const { tenant, opensWarehouses } = useWarehouseAccess();
    const tenantId = tenant?.tenantId;
    const [starting, setStarting] = useState(false);
    const enabled = !!tenantId && opensWarehouses;
    const { data: inventories = [], isLoading, isError } = useQuery({
        queryKey: ['inventories', tenantId, 'all'],
        queryFn: () => inventoriesApi.getAll(tenantId!),
        enabled,
    });
    const { data: warehouses = [] } = useQuery({
        queryKey: ['warehouses', tenantId],
        queryFn: () => warehousesApi.getAll(tenantId!),
        enabled,
    });

    if (!opensWarehouses) return <Navigate to="/warehouse/products" replace />;
    if (isLoading) return <p className="text-sm text-gray-500">Loading…</p>;
    if (isError || !tenantId) return <EmptyState icon={ClipboardList} text="Couldn't load the inventories. Try again in a moment." />;

    const canStart = warehouses.some((w) => w.canManage);
    const groups = [
        { title: 'Open', items: inventories.filter((i) => !i.isCompleted) },
        { title: 'Completed', items: inventories.filter((i) => i.isCompleted) },
    ].filter((g) => g.items.length > 0);

    return (
        <div className="space-y-5">
            {canStart && <PrimaryButton icon={Plus} onClick={() => setStarting(true)}>Start inventory</PrimaryButton>}
            {groups.length === 0 && <EmptyState icon={ClipboardList} text={canStart ? 'No inventories yet.' : 'No inventories you help with.'} />}
            {groups.map((g) => (
                <section key={g.title} className="space-y-2">
                    <h2 className="text-sm font-semibold text-gray-700">{g.title}</h2>
                    <ul className="divide-y divide-gray-100 overflow-hidden rounded-2xl border border-gray-200 bg-white">
                        {g.items.map((i) => <li key={i.id}><Row tenantId={tenantId} inventory={i} /></li>)}
                    </ul>
                </section>
            ))}
            {starting && (
                <StartInventoryDialog
                    tenantId={tenantId}
                    warehouses={warehouses}
                    suggested={inventories.find((i) => i.isShared)?.warehouses.map((w) => w.id) ?? []}
                    onClose={() => setStarting(false)}
                />
            )}
        </div>
    );
}

function Row({ tenantId, inventory: i }: { tenantId: string; inventory: InventoryListItem }) {
    const names = i.warehouses.map((w) => w.name).join(' + ');
    return (
        <Link to={`/inventories/${tenantId}/${i.isShared ? 'shared/' : ''}${i.id}`} className="flex items-center gap-4 px-4 py-3.5 hover:bg-gray-50 focus-visible:bg-gray-50 focus-visible:outline-none">
            <span className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${i.isCompleted ? 'bg-gray-100 text-gray-500' : 'bg-emerald-50 text-emerald-700'}`}>
                {i.isCompleted ? <Lock className="h-4 w-4" /> : <ClipboardList className="h-5 w-5" />}
            </span>
            <span className="min-w-0 flex-1">
                <span className="block truncate font-medium text-gray-900">{i.name ?? names}</span>
                <span className="block truncate text-sm text-gray-500">
                    {i.name && `${names} · `}{i.isCompleted ? `Completed ${formatDateTime(i.completedAt)}` : `Open since ${formatDateTime(i.startedAt)}`}
                </span>
                <span className="block truncate text-xs text-gray-400">{i.number}{i.comment && ` · ${i.comment}`}</span>
            </span>
            <ChevronRight className="h-4 w-4 shrink-0 text-gray-300" />
        </Link>
    );
}

import { useState } from 'react';
import { Navigate } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { Building2, List, Network, Warehouse as WarehouseIcon, type LucideIcon } from 'lucide-react';
import { warehousesApi } from '../../api/warehouses';
import { useWarehouseAccess } from '../../access/useWarehouseAccess';
import { Dropdown, EmptyState, SearchInput, Toolbar } from '../../components/ui';
import { WarehouseChart } from '../../components/warehouse/WarehouseChart';
import { WarehouseGroupCard } from '../../components/warehouse/WarehouseGroupCard';
import { countNodes, filterNodes, groupByOwner } from '../../components/warehouse/warehouseTree';

type View = 'list' | 'chart';

/** The company's warehouses the user may look into, under the departments they belong to. */
export function WarehousePage() {
    const { tenant, opensWarehouses } = useWarehouseAccess();
    const tenantId = tenant?.tenantId;
    const [search, setSearch] = useState('');
    const [ownerId, setOwnerId] = useState('all');
    const [view, setView] = useState<View>('list');

    const { data: warehouses = [], isLoading, isError } = useQuery({
        queryKey: ['warehouses', tenantId],
        queryFn: () => warehousesApi.getAll(tenantId!),
        enabled: !!tenantId && opensWarehouses,
    });

    // Someone who only manages products has nothing to see here.
    if (!opensWarehouses) return <Navigate to="/warehouse/products" replace />;
    if (isLoading) return <p className="text-sm text-gray-500">Loading…</p>;
    if (isError) return <EmptyState icon={WarehouseIcon} text="Couldn't load the warehouses. Try again in a moment." />;
    if (warehouses.length === 0) return <EmptyState icon={WarehouseIcon} text="No warehouses here yet." />;

    const owners = groupByOwner(warehouses);
    const q = search.trim().toLowerCase();
    const groups = owners
        .filter((g) => ownerId === 'all' || g.id === ownerId)
        .map((g) => {
            const roots = q ? filterNodes(g.roots, (w) => w.name.toLowerCase().includes(q) || !!w.description?.toLowerCase().includes(q)) : g.roots;
            return { ...g, roots, count: countNodes(roots) };
        })
        .filter((g) => g.count > 0);

    return (
        <div className="space-y-5">
            <Toolbar>
                <SearchInput value={search} onChange={setSearch} placeholder="Search warehouses" />
                {owners.length > 1 && (
                    <Dropdown
                        icon={<Building2 className="h-4 w-4" />}
                        prefix="Department"
                        value={ownerId}
                        options={[{ value: 'all', label: 'All' }, ...owners.map((g) => ({ value: g.id, label: g.name }))]}
                        onChange={setOwnerId}
                    />
                )}
                <div role="group" aria-label="View" className="flex h-11 overflow-hidden rounded-xl border border-gray-200 bg-white">
                    <ViewButton icon={List} label="List" on={view === 'list'} onClick={() => setView('list')} />
                    <ViewButton icon={Network} label="Chart" on={view === 'chart'} onClick={() => setView('chart')} />
                </div>
            </Toolbar>

            {groups.length === 0 ? (
                <EmptyState icon={WarehouseIcon} text="No warehouses match." actionLabel="Clear filters" onAction={() => { setSearch(''); setOwnerId('all'); }} />
            ) : view === 'chart' ? (
                <WarehouseChart companyName={tenant!.name} groups={groups} />
            ) : (
                <div className="grid grid-cols-1 items-start gap-4 xl:grid-cols-2">
                    {groups.map((g) => <WarehouseGroupCard key={g.id} group={g} expandAll={!!q} />)}
                </div>
            )}
        </div>
    );
}

function ViewButton({ icon: Icon, label, on, onClick }: { icon: LucideIcon; label: string; on: boolean; onClick: () => void }) {
    return (
        <button
            type="button"
            title={label}
            aria-label={label}
            aria-pressed={on}
            onClick={onClick}
            className={`flex w-12 items-center justify-center transition ${on ? 'bg-brand-50 text-brand-700' : 'text-gray-400 hover:bg-gray-50 hover:text-gray-700'}`}
        >
            <Icon className="h-5 w-5" />
        </button>
    );
}

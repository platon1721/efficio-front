import { useState } from 'react';
import { useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { ArrowLeft, Warehouse as WarehouseIcon } from 'lucide-react';
import { warehousesApi } from '../../api/warehouses';
import { useWarehouseAccess } from '../../access/useWarehouseAccess';
import { EmptyState, UnderlineTabs } from '../../components/ui';
import { WarehouseInventories } from './WarehouseInventories';
import { WarehouseProducts } from './WarehouseProducts';

type Tab = 'products' | 'inventories';

/** One warehouse: what it keeps and its inventories. */
export function WarehouseDetailPage() {
    const { warehouseId } = useParams<{ warehouseId: string }>();
    const { tenant, opensWarehouses } = useWarehouseAccess();
    const navigate = useNavigate();
    const [params, setParams] = useSearchParams();
    const [tab, setTab] = useState<Tab>(params.get('tab') === 'inventories' ? 'inventories' : 'products');

    const { data: warehouses, isLoading } = useQuery({
        queryKey: ['warehouses', tenant?.tenantId],
        queryFn: () => warehousesApi.getAll(tenant!.tenantId),
        enabled: !!tenant && opensWarehouses,
    });
    const warehouse = warehouses?.find((w) => w.id === warehouseId);

    if (isLoading) return <p className="text-sm text-gray-500">Loading…</p>;
    if (!tenant || !warehouse) return <EmptyState icon={WarehouseIcon} text="This warehouse isn't here, or you don't have access to it." />;

    return (
        <div className="space-y-5">
            <div className="flex items-center gap-3">
                <button aria-label="Back to warehouses" onClick={() => navigate('/warehouse')} className="rounded-lg p-2 text-gray-400 hover:bg-gray-100 hover:text-gray-700">
                    <ArrowLeft className="h-5 w-5" />
                </button>
                <div className="min-w-0">
                    <h2 className="truncate text-lg font-semibold text-gray-900">{warehouse.name}</h2>
                    {warehouse.parentName && <p className="truncate text-sm text-gray-500">{warehouse.parentName}</p>}
                </div>
            </div>
            <UnderlineTabs
                items={[{ key: 'products', label: 'What it keeps' }, { key: 'inventories', label: 'Inventories' }]}
                active={tab}
                onChange={(next: Tab) => { setTab(next); setParams(next === 'products' ? {} : { tab: next }, { replace: true }); }}
            />
            {tab === 'products'
                ? <WarehouseProducts tenantId={tenant.tenantId} warehouse={warehouse} />
                : <WarehouseInventories tenantId={tenant.tenantId} warehouse={warehouse} />}
        </div>
    );
}

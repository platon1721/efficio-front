import { useState } from 'react';
import { Outlet, useLocation, useNavigate } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { Plus, Warehouse as WarehouseIcon } from 'lucide-react';
import { warehousesApi } from '../../api/warehouses';
import { useWarehouseAccess } from '../../access/useWarehouseAccess';
import { NoAccess } from '../../components/NoAccess';
import { EmptyState, PageHeader, PrimaryButton, UnderlineTabs } from '../../components/ui';
import { NewWarehouseDialog } from '../../components/warehouse/NewWarehouseDialog';

/** What the warehouse pages share: the company, whether it uses the module, and the tabs. */
export function WarehouseLayout() {
    const { tenant, enabled, opensWarehouses, readsProducts, managesProducts } = useWarehouseAccess();
    const { pathname } = useLocation();
    const navigate = useNavigate();
    const [creating, setCreating] = useState(false);
    const atWarehouses = pathname.replace(/\/$/, '') === '/warehouse';
    const { data: places = [] } = useQuery({
        queryKey: ['warehouse-places', tenant?.tenantId],
        queryFn: () => warehousesApi.getPlaces(tenant!.tenantId),
        enabled: atWarehouses && !!tenant && enabled && opensWarehouses,
    });

    if (!tenant) return <EmptyState icon={WarehouseIcon} text="Warehouses appear once you belong to a department." />;
    if (!enabled) return <EmptyState icon={WarehouseIcon} text={`${tenant.name} doesn't use the Warehouse module.`} />;
    if (!opensWarehouses && !readsProducts) return <NoAccess />;

    const tabs = [
        ...(opensWarehouses ? [{ key: '/warehouse', label: 'Warehouses' }, { key: '/warehouse/inventories', label: 'Inventories' }] : []),
        ...(readsProducts ? [{ key: '/warehouse/products', label: 'Products' }, { key: '/warehouse/recipes', label: 'Recipes' }] : []),
        ...(managesProducts ? [{ key: '/warehouse/setup', label: 'Types and units' }] : []),
    ];

    return (
        <div className="space-y-6">
            <PageHeader
                icon={WarehouseIcon}
                tone="amber"
                title="Warehouse"
                subtitle={tenant.name}
                action={atWarehouses && places.length > 0 && <PrimaryButton icon={Plus} onClick={() => setCreating(true)}>New warehouse</PrimaryButton>}
            />
            {tabs.length > 1 && <UnderlineTabs items={tabs} active={tabs.slice(1).find((t) => pathname.startsWith(t.key))?.key ?? '/warehouse'} onChange={navigate} />}
            {/* Another company starts afresh: no filters or open window from the previous one. */}
            <Outlet key={tenant.tenantId} />
            {creating && <NewWarehouseDialog tenantId={tenant.tenantId} places={places} onClose={() => setCreating(false)} />}
        </div>
    );
}

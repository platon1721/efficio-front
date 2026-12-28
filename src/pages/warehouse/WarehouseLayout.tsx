import { Outlet, useLocation, useNavigate } from 'react-router-dom';
import { Warehouse as WarehouseIcon } from 'lucide-react';
import { useWarehouseAccess } from '../../access/useWarehouseAccess';
import { NoAccess } from '../../components/NoAccess';
import { EmptyState, PageHeader, UnderlineTabs } from '../../components/ui';

/** What the warehouse pages share: the company, whether it uses the module, and the tabs. */
export function WarehouseLayout() {
    const { tenant, enabled, opensWarehouses, readsProducts, managesProducts } = useWarehouseAccess();
    const { pathname } = useLocation();
    const navigate = useNavigate();

    if (!tenant) return <EmptyState icon={WarehouseIcon} text="Warehouses appear once you belong to a department." />;
    if (!enabled) return <EmptyState icon={WarehouseIcon} text={`${tenant.name} doesn't use the Warehouse module.`} />;
    if (!opensWarehouses && !readsProducts) return <NoAccess />;

    const tabs = [
        ...(opensWarehouses ? [{ key: '/warehouse', label: 'Warehouses' }] : []),
        ...(readsProducts ? [{ key: '/warehouse/products', label: 'Products' }] : []),
        ...(managesProducts ? [{ key: '/warehouse/setup', label: 'Types and units' }] : []),
    ];

    return (
        <div className="space-y-6">
            <PageHeader icon={WarehouseIcon} tone="amber" title="Warehouse" subtitle={tenant.name} />
            {tabs.length > 1 && <UnderlineTabs items={tabs} active={pathname.replace(/\/$/, '')} onChange={navigate} />}
            {/* Another company starts afresh: no filters or open window from the previous one. */}
            <Outlet key={tenant.tenantId} />
        </div>
    );
}

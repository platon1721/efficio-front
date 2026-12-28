import { Modules, hasModule } from './modules';
import { Permissions, canAnywhere, openWarehouse, readProducts } from './permissions';
import { useWorkTenant } from './useWorkTenant';

/** The company the warehouse pages work in, and which of them the user may open. */
export function useWarehouseAccess() {
    const tenant = useWorkTenant(Modules.warehouse);
    const enabled = hasModule(tenant, Modules.warehouse);
    const has = (keys: string[]) => enabled && keys.some((key) => canAnywhere(tenant, key));
    return {
        tenant,
        enabled,
        opensWarehouses: has(openWarehouse),
        readsProducts: has(readProducts),
        managesProducts: has([Permissions.products.manage]),
    };
}

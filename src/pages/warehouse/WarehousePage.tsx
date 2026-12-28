import { useQuery } from '@tanstack/react-query';
import { CornerDownRight, Warehouse as WarehouseIcon } from 'lucide-react';
import { Navigate, useNavigate } from 'react-router-dom';
import { warehousesApi } from '../../api/warehouses';
import { useWarehouseAccess } from '../../access/useWarehouseAccess';
import { EmptyState } from '../../components/ui';
import type { Warehouse } from '../../types/api';

/** The company's warehouses the user may look into, each under the department it belongs to. */
export function WarehousePage() {
    const navigate = useNavigate();
    const { tenant, opensWarehouses } = useWarehouseAccess();
    const tenantId = tenant?.tenantId;

    const { data: warehouses = [], isLoading, isError } = useQuery({
        queryKey: ['warehouses', tenantId],
        queryFn: () => warehousesApi.getAll(tenantId!),
        enabled: !!tenantId && opensWarehouses,
    });

    // Someone who only manages products has nothing to see here.
    if (!opensWarehouses) return <Navigate to="/warehouse/products" replace />;

    const canAddDepartments = !!tenant?.access.departments;

    return (
        <div className="space-y-6">
            {isLoading ? (
                <p className="text-sm text-gray-500">Loading…</p>
            ) : isError ? (
                <EmptyState icon={WarehouseIcon} text="Couldn't load the warehouses. Try again in a moment." />
            ) : warehouses.length === 0 ? (
                <EmptyState
                    icon={WarehouseIcon}
                    text={canAddDepartments
                        ? 'No warehouses yet. Open the department it belongs to and add a sub-department of the Warehouse type.'
                        : 'No warehouses you can open yet.'}
                    actionLabel={canAddDepartments ? 'Go to departments' : undefined}
                    onAction={() => navigate(`/tenants/${tenantId}/departments`)}
                />
            ) : (
                <div className="space-y-6">
                    {groupByOwner(warehouses).map((group) => (
                        <section key={group.id} className="space-y-3">
                            <h2 className="text-sm font-semibold text-gray-700">{group.name}</h2>
                            <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                                {group.warehouses.map(({ warehouse, inside }) => (
                                    <WarehouseCard key={warehouse.id} warehouse={warehouse} inside={inside} />
                                ))}
                            </ul>
                        </section>
                    ))}
                </div>
            )}
        </div>
    );
}

function WarehouseCard({ warehouse, inside }: { warehouse: Warehouse; inside?: string }) {
    const right = warehouse.canManage ? 'Manage' : warehouse.canWriteOff ? 'Write off' : 'View';
    return (
        <li className="rounded-2xl border border-gray-200 bg-white p-5">
            <div className="flex items-start gap-3">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-amber-50 text-amber-600">
                    <WarehouseIcon className="h-5 w-5" />
                </span>
                <div className="min-w-0 flex-1">
                    <h3 className="truncate font-semibold text-gray-900">{warehouse.name}</h3>
                    {inside && (
                        <p className="flex items-center gap-1 truncate text-xs text-gray-500">
                            <CornerDownRight className="h-3 w-3 shrink-0" /> in {inside}
                        </p>
                    )}
                </div>
                <span className="shrink-0 rounded-full bg-gray-100 px-2 py-0.5 text-xs font-medium text-gray-600">{right}</span>
            </div>
            {warehouse.description && <p className="mt-3 text-sm text-gray-500">{warehouse.description}</p>}
        </li>
    );
}

interface OwnerGroup {
    id: string;
    name: string;
    warehouses: { warehouse: Warehouse; inside?: string }[];
}

/**
 * Splits warehouses by the department they belong to. A warehouse inside another
 * one stays in its group, right after it, and says what it is in.
 */
function groupByOwner(warehouses: Warehouse[]): OwnerGroup[] {
    const ids = new Set(warehouses.map((w) => w.id));
    const groups = new Map<string, OwnerGroup>();

    const add = (group: OwnerGroup, warehouse: Warehouse, inside?: string) => {
        group.warehouses.push({ warehouse, inside });
        warehouses.filter((w) => w.parentId === warehouse.id).forEach((w) => add(group, w, warehouse.name));
    };

    for (const warehouse of warehouses) {
        if (warehouse.parentId && ids.has(warehouse.parentId)) continue; // comes with the one it is in
        const id = warehouse.parentId ?? 'none';
        if (!groups.has(id)) groups.set(id, { id, name: warehouse.parentName ?? 'Other', warehouses: [] });
        add(groups.get(id)!, warehouse);
    }
    return [...groups.values()].sort((a, b) => a.name.localeCompare(b.name));
}

import { useQuery } from '@tanstack/react-query';
import { inventoriesApi } from '../../api/warehouses';
import type { WarehouseItem } from '../../types/api';

const none: WarehouseItem[] = [];

/** The company's products the warehouse of this inventory doesn't keep. Only whoever runs it can add them. */
export function useOtherProducts(tenantId: string, inventoryId: string, canManage: boolean): WarehouseItem[] {
    const { data = none } = useQuery({
        queryKey: ['other-products', tenantId, inventoryId],
        queryFn: () => inventoriesApi.getOtherProducts(tenantId, inventoryId),
        enabled: canManage,
        staleTime: 60_000,
    });
    return data;
}

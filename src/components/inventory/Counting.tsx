import { useState } from 'react';
import type { Inventory, WarehouseItem } from '../../types/api';
import { CountDialog } from './CountDialog';
import { CountList, type CountRow } from './CountList';
import { countedProducts, describeAmount } from './content';
import { useOtherProducts } from './useOtherProducts';

/** Counting one warehouse. */
export function Counting({ tenantId, inventory, onChange }: { tenantId: string; inventory: Inventory; onChange: (next: Inventory) => void }) {
    const [open, setOpen] = useState<{ item: WarehouseItem; code?: string } | null>(null);
    const others = useOtherProducts(tenantId, inventory.id, inventory.canManage);
    const counted = countedProducts(inventory);
    const totals = new Map(inventory.totals.map((t) => [t.productId, t.quantity]));

    const rowOf = (item: WarehouseItem): CountRow => {
        const total = totals.get(item.id);
        const amount = total === undefined ? undefined : describeAmount(item, total);
        return { item, state: counted.has(item.id) ? 'done' : 'none', amount: amount?.main, note: amount?.also };
    };

    return (
        <>
            <CountList
                tenantId={tenantId}
                products={inventory.items.filter((i) => !i.isRecipe).map(rowOf)}
                recipes={inventory.items.filter((i) => i.isRecipe).map(rowOf)}
                others={others}
                othersTitle={`Not in ${inventory.warehouseName} yet`}
                onOpen={(item, code) => setOpen({ item, code })}
            />
            {open && (
                <CountDialog
                    key={open.item.id}
                    tenantId={tenantId}
                    item={open.item}
                    code={open.code}
                    places={[{
                        inventoryId: inventory.id, name: inventory.warehouseName,
                        counted: counted.has(open.item.id), quantity: totals.get(open.item.id),
                        adds: !inventory.items.some((i) => i.id === open.item.id),
                    }]}
                    onChange={onChange}
                    onClose={() => setOpen(null)}
                />
            )}
        </>
    );
}

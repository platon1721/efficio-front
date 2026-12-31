import { useState } from 'react';
import type { Inventory, SharedInventory, SharedInventoryProduct } from '../../types/api';
import { CountDialog, type CountPlace } from './CountDialog';
import { CountList, type CountRow } from './CountList';
import { describeAmount, isCountedEverywhere } from './content';
import { useOtherProducts } from './useOtherProducts';

/** Counting everything in one list. Which warehouse an amount goes to is chosen when it is entered. */
export function SharedCounting({ tenantId, shared, onChange }: { tenantId: string; shared: SharedInventory; onChange: (next: Inventory) => void }) {
    const [open, setOpen] = useState<{ id: string; code?: string } | null>(null);
    /** The last one counted in: most likely where the person still is. */
    const [lastPlace, setLastPlace] = useState<string>();

    // What the first warehouse doesn't keep, without what another one here does.
    const listed = new Set(shared.products.map((p) => p.productId));
    const others = useOtherProducts(tenantId, shared.parts[0].inventoryId, shared.canManage).filter((i) => !listed.has(i.id));

    const rowOf = (product: SharedInventoryProduct): CountRow => {
        const item = product.item;
        const counted = product.quantities.filter((x) => x.counted).length;
        const has = product.quantities.some((x) => x.quantity != null);
        const all = product.quantities.length;
        return {
            item,
            state: isCountedEverywhere(product) ? 'done' : counted > 0 ? 'partly' : 'none',
            amount: has ? describeAmount(item, product.total).main : undefined,
            note: `${counted}/${all} ${all === 1 ? 'warehouse' : 'warehouses'}`,
        };
    };
    const rows = (products: SharedInventoryProduct[]) => products.map(rowOf);

    const known = open && [...shared.products, ...shared.recipes].find((p) => p.productId === open.id);
    const item = known?.item ?? others.find((i) => i.id === open?.id);
    const places = item ? shared.parts.flatMap((part): CountPlace[] => {
        const place = { inventoryId: part.inventoryId, name: part.warehouseName, department: part.departmentName };
        const here = known?.quantities.find((x) => x.inventoryId === part.inventoryId);
        if (here) return [{ ...place, counted: here.counted, quantity: here.quantity }];
        return shared.canManage && !item.isRecipe ? [{ ...place, counted: false, adds: true }] : [];
    }) : [];

    return (
        <>
            <CountList tenantId={tenantId} products={rows(shared.products)} recipes={rows(shared.recipes)}
                others={others} othersTitle="Not in these warehouses yet" onOpen={(item, code) => setOpen({ id: item.id, code })} />
            {item && (
                <CountDialog
                    key={item.id}
                    tenantId={tenantId}
                    item={item}
                    code={open?.code}
                    places={places}
                    suggested={lastPlace}
                    onChange={(next) => { setLastPlace(next.id); onChange(next); }}
                    onClose={() => setOpen(null)}
                />
            )}
        </>
    );
}

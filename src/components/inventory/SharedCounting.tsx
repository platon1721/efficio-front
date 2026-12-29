import { useState } from 'react';
import type { Inventory, SharedInventory, SharedInventoryProduct } from '../../types/api';
import { CountDialog } from './CountDialog';
import { CountList, type CountRow } from './CountList';
import { describeAmount, isCountedEverywhere } from './content';

/** Counting everything in one list. Which warehouse an amount goes to is chosen when it is entered. */
export function SharedCounting({ tenantId, shared, onChange }: { tenantId: string; shared: SharedInventory; onChange: (next: Inventory) => void }) {
    const [open, setOpen] = useState<{ id: string; code?: string } | null>(null);
    /** The last one counted in: most likely where the person still is. */
    const [lastPlace, setLastPlace] = useState<string>();

    const rowOf = (product: SharedInventoryProduct): CountRow => {
        const item = product.item!;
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
    const rows = (products: SharedInventoryProduct[]) => products.filter((p) => p.item).map(rowOf);

    const opened = open && [...shared.products, ...shared.recipes].find((p) => p.productId === open.id);
    const places = opened ? shared.parts.flatMap((part) => {
        const here = opened.quantities.find((x) => x.inventoryId === part.inventoryId);
        return here ? [{ inventoryId: part.inventoryId, name: part.warehouseName, department: part.departmentName, counted: here.counted, quantity: here.quantity }] : [];
    }) : [];

    return (
        <>
            <CountList tenantId={tenantId} products={rows(shared.products)} recipes={rows(shared.recipes)} onOpen={(item, code) => setOpen({ id: item.id, code })} />
            {opened?.item && (
                <CountDialog
                    key={opened.productId}
                    tenantId={tenantId}
                    item={opened.item}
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

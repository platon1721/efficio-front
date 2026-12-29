import type { Inventory, WarehouseItem } from '../../types/api';
import { roundAmount } from '../../utils/numbers';

/** Bottles as what is in them: 5.29 bottles of 70 cl are 370 cl. Empty when a piece has no size. */
export const contentOf = (item: WarehouseItem, quantity: number) =>
    item.contentQuantity ? `${roundAmount(quantity * item.contentQuantity)} ${item.contentUnitSymbol ?? ''}` : '';

/** Gin that came in only as a part of a mix still has its bottles to count. */
export const countedProducts = (inventory: Inventory) =>
    new Set(inventory.entries.filter((e) => !e.fromRecipe).map((e) => e.productId));

export const leftToCount = (inventory: Inventory) => {
    const counted = countedProducts(inventory);
    return inventory.items.filter((i) => !i.isRecipe && !counted.has(i.id)).length;
};

export const notCountedWarning = (left: number) => (left > 0 ? `${left} ${left === 1 ? 'product is' : 'products are'} not counted. ` : '');

/** Without what a file name can't have. */
export const excelName = (...parts: (string | null | undefined)[]) => `${parts.filter(Boolean).join(' ').replace(/[\\/:*?"<>|]+/g, ' ')}.xlsx`;

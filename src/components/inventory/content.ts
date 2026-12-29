import type { Inventory, SharedInventoryProduct, WarehouseItem } from '../../types/api';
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

export const notCountedWarning = (left: number) => (left > 0 ? `${left} ${left === 1 ? 'product is' : 'products are'} not counted and will be 0 in Excel. ` : '');

/** Without what a file name can't have. */
export const excelName = (...parts: (string | null | undefined)[]) => `${parts.filter(Boolean).join(' ').replace(/[\\/:*?"<>|]+/g, ' ')}.xlsx`;

/** Variants of different sizes: the number of bottles says little, what is in them counts. */
export const hasMixedSizes = (item: WarehouseItem) =>
    !!item.contentQuantity && item.packages.some((p) => p.isVariant && !!p.contentQuantity && p.contentQuantity !== item.contentQuantity);

/** An amount to read at a glance: whole pieces as pieces, a part of one as what is in it ("175 cl", and "2.5 pcs" beside it). */
export function describeAmount(item: WarehouseItem, quantity: number): { main: string; also?: string } {
    if (hasMixedSizes(item)) return { main: contentOf(item, quantity) };
    const own = `${roundAmount(quantity)} ${item.unitSymbol}`;
    const content = quantity % 1 !== 0 ? contentOf(item, quantity) : '';
    return content ? { main: content, also: own } : { main: own };
}

/** Counted by itself in every warehouse that keeps it. */
export const isCountedEverywhere = (product: SharedInventoryProduct) => product.quantities.every((x) => x.counted);

/** UPC-A is EAN-13 without its leading zero; the API keeps the longer one. */
const sameCode = (code: string) => (/^\d{12}$/.test(code) ? `0${code}` : code).toLowerCase();

/** Its own barcode, or that of a package of it. */
export const hasBarcode = (item: Pick<WarehouseItem, 'barcode' | 'packages'>, code: string) =>
    [item.barcode, ...item.packages.map((p) => p.barcode)].some((own) => !!own && sameCode(own) === sameCode(code));

export const packageOf = (item: WarehouseItem, code?: string) =>
    code ? item.packages.find((p) => !!p.barcode && sameCode(p.barcode) === sameCode(code)) : undefined;

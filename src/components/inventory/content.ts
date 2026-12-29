import type { WarehouseItem } from '../../types/api';
import { roundAmount } from '../../utils/numbers';

/** Bottles as what is in them: 5.29 bottles of 70 cl are 370 cl. Empty when a piece has no size. */
export const contentOf = (item: WarehouseItem, quantity: number) =>
    item.contentQuantity ? `${roundAmount(quantity * item.contentQuantity)} ${item.contentUnitSymbol ?? ''}` : '';

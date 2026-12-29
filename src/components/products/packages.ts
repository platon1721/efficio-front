import { parseAmount } from '../../utils/numbers';

/** A package being edited; the amount is still text. */
export interface PackageLine {
    key: string;
    name: string;
    amount: string;
    barcode: string;
}

export const sameName = (a: string, b: string) => a.trim().toLowerCase() === b.trim().toLowerCase();

/** Every package needs a name of its own and an amount. */
export const packagesComplete = (lines: PackageLine[]) =>
    lines.every((l, i) => l.name.trim() && parseAmount(l.amount) !== null && !lines.some((o, j) => j < i && sameName(o.name, l.name)));

export const newPackage = (name: string): PackageLine => ({ key: Math.random().toString(36).slice(2, 10), name, amount: '', barcode: '' });

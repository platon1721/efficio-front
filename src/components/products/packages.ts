import type { ProductPackage } from '../../types/api';
import { formatAmount, parseAmount } from '../../utils/numbers';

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

/** A variant being edited: a flavour or a bottle size that goes under the same product. */
export interface VariantLine {
    key: string;
    name: string;
    /** How much one holds; empty when the same as the product. */
    size: string;
    countSeparately: boolean;
    barcode: string;
    /** The picture it has. */
    imageVersion?: string | null;
    /** The name the picture is stored under, in case the name is being changed. */
    savedName?: string;
    /** A new picture, null to remove the current one, undefined to leave it. */
    picture?: Blob | null;
}

export const newVariant = (): VariantLine => ({ key: Math.random().toString(36).slice(2, 10), name: '', size: '', countSeparately: false, barcode: '' });

/** One of another size is always counted by itself: as the product it would be taken for the usual size. */
export function hasOwnSize(line: VariantLine, productSize?: string) {
    const size = parseAmount(line.size);
    return productSize !== undefined && size !== null && size !== parseAmount(productSize);
}

/** Every variant needs a name of its own, which no package has either. */
export const variantsComplete = (lines: VariantLine[], packages: PackageLine[]) =>
    lines.every((l, i) => l.name.trim() && (!l.size.trim() || parseAmount(l.size) !== null)
        && !lines.some((o, j) => j < i && sameName(o.name, l.name)) && !packages.some((p) => sameName(p.name, l.name)));

/** For a list: "3 variants, Case 24". */
export function describePackages(packages: ProductPackage[]) {
    const variants = packages.filter((p) => p.isVariant).length;
    return [
        ...(variants > 0 ? [`${variants} variant${variants === 1 ? '' : 's'}`] : []),
        ...packages.filter((p) => !p.isVariant).map((p) => `${p.name} ${formatAmount(p.quantity)}`),
    ].join(', ');
}

/** By the product's name, or that of a variant: "aromatic" finds the gin too. */
export const matchesName = (product: { name: string; packages: ProductPackage[] }, q: string) =>
    product.name.toLowerCase().includes(q) || product.packages.some((p) => p.isVariant && `${product.name} ${p.name}`.toLowerCase().includes(q));

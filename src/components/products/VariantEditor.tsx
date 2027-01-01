import { Plus, Trash2 } from 'lucide-react';
import type { Product } from '../../types/api';
import { formInput } from '../ui';
import { BarcodeInput } from './BarcodeInput';
import { PictureField } from './PictureField';
import { hasOwnSize, newVariant, type VariantLine } from './packages';

/** Flavours and bottle sizes that go under one product: each has a barcode, their amounts are added up. */
export function VariantEditor({ tenantId, product, lines, onChange, size, readOnly }: {
    tenantId: string;
    product?: Product;
    lines: VariantLine[];
    onChange: (lines: VariantLine[]) => void;
    /** Of the product, e.g. "70" and "cl"; without it the variants have none either. */
    size: { amount: string; unit: string } | null;
    readOnly: boolean;
}) {
    const change = (key: string, part: Partial<VariantLine>) => onChange(lines.map((l) => (l.key === key ? { ...l, ...part } : l)));

    return (
        <div className="rounded-xl border border-gray-200 p-4">
            <div className="flex items-center justify-between gap-3">
                <div>
                    <p className="text-sm font-medium text-gray-700">Variants <span className="font-normal text-gray-400">(optional)</span></p>
                    <p className="text-xs text-gray-500">Flavours or bottle sizes that go under this product.</p>
                </div>
                <button type="button" aria-label="Add variant" onClick={() => onChange([...lines, newVariant()])} className="inline-flex shrink-0 items-center gap-1.5 rounded-lg border border-gray-300 px-3 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50 disabled:hidden">
                    <Plus className="h-4 w-4" /> Add
                </button>
            </div>

            {lines.length > 0 && (
                <ul className="mt-3 divide-y divide-gray-100">
                    {lines.map((line) => {
                        const name = line.name.trim() || 'variant';
                        return (
                            <li key={line.key} className="flex items-start gap-3 py-3 last:pb-0">
                                <PictureField
                                    tenantId={tenantId}
                                    product={product}
                                    variant={{ name: line.savedName ?? line.name, imageVersion: line.imageVersion }}
                                    picture={line.picture}
                                    onChange={(picture) => change(line.key, { picture })}
                                    readOnly={readOnly}
                                />
                                <div className="flex min-w-0 flex-1 flex-wrap items-center gap-2">
                                    <input
                                        aria-label="Variant name"
                                        maxLength={64}
                                        placeholder="e.g. London Dry"
                                        value={line.name}
                                        onChange={(e) => change(line.key, { name: e.target.value })}
                                        className={`${formInput} mt-0! w-auto! min-w-36 flex-1`}
                                    />
                                    {size && (
                                        <span className="flex items-center gap-1.5 text-sm text-gray-500">
                                            <input
                                                inputMode="decimal"
                                                aria-label={`Size of the ${name}`}
                                                placeholder={size.amount}
                                                value={line.size}
                                                onChange={(e) => change(line.key, { size: e.target.value })}
                                                className={`${formInput} mt-0! w-20! text-right`}
                                            />
                                            {size.unit}
                                        </span>
                                    )}
                                    <BarcodeInput
                                        label={`Barcode of the ${name}`}
                                        placeholder="Its barcode (optional)"
                                        value={line.barcode}
                                        onChange={(barcode) => change(line.key, { barcode })}
                                        className="min-w-full"
                                    />
                                    <label className="flex items-center gap-2 text-sm text-gray-700 has-disabled:text-gray-500">
                                        <input
                                            type="checkbox"
                                            checked={line.countSeparately || hasOwnSize(line, size?.amount)}
                                            disabled={hasOwnSize(line, size?.amount)}
                                            onChange={(e) => change(line.key, { countSeparately: e.target.checked })}
                                            className="h-4 w-4 rounded border-gray-300 accent-brand-600"
                                        />
                                        Count separately
                                    </label>
                                </div>
                                <button type="button" aria-label={`Remove ${name}`} onClick={() => onChange(lines.filter((l) => l.key !== line.key))} className="mt-1 rounded p-1.5 text-gray-400 hover:bg-red-50 hover:text-red-600 disabled:hidden">
                                    <Trash2 className="h-4 w-4" />
                                </button>
                            </li>
                        );
                    })}
                </ul>
            )}
            {!size && lines.length > 0 && <p className="mt-2 text-xs text-gray-500">To give each a size of its own, fill in the size of the product first.</p>}
        </div>
    );
}

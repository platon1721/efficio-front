import { useState } from 'react';
import { Plus, Search, Trash2 } from 'lucide-react';
import type { Product, Unit } from '../../types/api';
import { parseAmount } from '../../utils/numbers';
import { formInput } from '../ui';
import { byId, recipeTotal, unitsFor } from './productRules';

/** A line being edited; the amount is still text. */
export interface RecipeLine {
    productId: string;
    amount: string;
    unitId: string;
}

const MAX_RESULTS = 8;

/** What goes into one piece: amounts as a bartender writes them, 2 cl + 2 cl + 2 cl. */
export function RecipeEditor({ lines, onChange, products, units, exclude, productName }: {
    lines: RecipeLine[];
    onChange: (lines: RecipeLine[]) => void;
    products: Product[];
    units: Unit[];
    /** The product being edited: it can't be part of itself. */
    exclude?: string;
    productName: string;
}) {
    const [search, setSearch] = useState('');
    const known = byId(products);

    const q = search.trim().toLowerCase();
    const matches = q
        ? products.filter((p) => p.isActive && p.id !== exclude && !lines.some((l) => l.productId === p.id)
            && (p.name.toLowerCase().includes(q) || p.barcode === q))
        : [];

    const add = (product: Product) => {
        onChange([...lines, { productId: product.id, amount: '', unitId: unitsFor(product, units)[0]?.id ?? '' }]);
        setSearch('');
    };
    const change = (index: number, part: Partial<RecipeLine>) => onChange(lines.map((l, i) => (i === index ? { ...l, ...part } : l)));

    const total = recipeTotal(
        lines.map((l) => ({ productId: l.productId, unitId: l.unitId, quantity: parseAmount(l.amount) ?? 0 })).filter((l) => l.quantity > 0),
        units,
    );

    return (
        <div className="rounded-xl border border-gray-200 p-4">
            <p className="text-sm text-gray-500">What goes into one piece.</p>

            {lines.length > 0 && (
                <ul className="mt-3 space-y-2">
                    {lines.map((line, index) => {
                        const product = known.get(line.productId);
                        const name = product?.name ?? 'Unknown product';
                        return (
                            <li key={line.productId} className="flex items-center gap-2">
                                <span className="min-w-0 flex-1 truncate text-sm font-medium text-gray-900">{name}</span>
                                <input
                                    inputMode="decimal"
                                    autoFocus={line.amount === ''}
                                    aria-label={`Amount of ${name}`}
                                    placeholder="0"
                                    value={line.amount}
                                    onChange={(e) => change(index, { amount: e.target.value })}
                                    className={`${formInput} mt-0! w-20! text-right`}
                                />
                                <select
                                    aria-label={`Unit of ${name}`}
                                    value={line.unitId}
                                    onChange={(e) => change(index, { unitId: e.target.value })}
                                    className={`${formInput} mt-0! w-24!`}
                                >
                                    {product && unitsFor(product, units).map((u) => <option key={u.id} value={u.id}>{u.symbol}</option>)}
                                </select>
                                <button type="button" aria-label={`Remove ${name}`} onClick={() => onChange(lines.filter((_, i) => i !== index))} className="rounded p-1.5 text-gray-400 hover:bg-red-50 hover:text-red-600">
                                    <Trash2 className="h-4 w-4" />
                                </button>
                            </li>
                        );
                    })}
                </ul>
            )}

            <div className="relative mt-3">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
                <input
                    aria-label="Find a product to add"
                    placeholder="Find a product to add"
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    onKeyDown={(e) => {
                        if (e.key !== 'Enter') return;
                        e.preventDefault(); // not the whole form
                        if (matches.length > 0) add(matches[0]);
                    }}
                    className={`${formInput} mt-0! pl-9!`}
                />
            </div>
            {q && (
                <ul className="mt-1 rounded-lg border border-gray-100 bg-gray-50 p-1">
                    {matches.slice(0, MAX_RESULTS).map((p) => (
                        <li key={p.id}>
                            <button type="button" onClick={() => add(p)} className="flex w-full items-center gap-2 rounded-md px-2.5 py-1.5 text-left text-sm text-gray-700 hover:bg-white">
                                <Plus className="h-3.5 w-3.5 shrink-0 text-brand-600" /> <span className="truncate">{p.name}</span>
                            </button>
                        </li>
                    ))}
                    {matches.length > MAX_RESULTS && <li className="px-2.5 py-1.5 text-xs text-gray-500">{matches.length - MAX_RESULTS} more; type a longer name.</li>}
                    {matches.length === 0 && <li className="px-2.5 py-1.5 text-sm text-gray-500">No product to add with this name. Create it first.</li>}
                </ul>
            )}

            {total && (
                <p className="mt-3 border-t border-gray-100 pt-3 text-sm text-gray-600">
                    One {productName.trim() || 'piece'}: <span className="font-semibold text-gray-900">{total}</span>
                </p>
            )}
        </div>
    );
}

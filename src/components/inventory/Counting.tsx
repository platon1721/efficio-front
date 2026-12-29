import { useState } from 'react';
import { Check, ClipboardList } from 'lucide-react';
import type { Inventory, WarehouseItem } from '../../types/api';
import { roundAmount } from '../../utils/numbers';
import { EmptyState, SearchInput } from '../ui';
import { CountDialog } from './CountDialog';
import { contentOf, countedProducts, leftToCount } from './content';

type Filter = 'all' | 'left' | 'recipes';

/** Find a product, enter how much there is. */
export function Counting({ tenantId, inventory, onChange }: { tenantId: string; inventory: Inventory; onChange: (next: Inventory) => void }) {
    const [search, setSearch] = useState('');
    const [filter, setFilter] = useState<Filter>('all');
    const [openId, setOpenId] = useState<string | null>(null);

    const counted = countedProducts(inventory);
    const left = leftToCount(inventory);
    const bought = inventory.items.filter((i) => !i.isRecipe);
    const recipes = inventory.items.filter((i) => i.isRecipe);
    const totals = new Map(inventory.totals.map((t) => [t.productId, t]));
    const open = inventory.items.find((i) => i.id === openId);

    const q = search.trim().toLowerCase();
    const found = (i: WarehouseItem) => i.name.toLowerCase().includes(q)
        || [i.barcode, ...i.packages.map((p) => p.barcode)].some((code) => code?.toLowerCase() === q);
    // A search looks everywhere; the filters are for walking through the list.
    const visible = q ? inventory.items.filter(found)
        : filter === 'recipes' ? recipes
            : filter === 'left' ? bought.filter((i) => !counted.has(i.id)) : bought;

    const chips: { key: Filter; label: string }[] = [
        { key: 'all', label: `All ${bought.length}` },
        { key: 'left', label: `Not counted ${left}` },
        ...(recipes.length > 0 ? [{ key: 'recipes' as const, label: `Mixes and cocktails ${recipes.length}` }] : []),
    ];
    const countedCount = bought.length - left;

    return (
        <div className="space-y-4">
            <div>
                <div className="flex justify-between text-sm text-gray-600"><span>{countedCount} of {bought.length} counted</span></div>
                <div className="mt-1.5 h-2 overflow-hidden rounded-full bg-gray-200">
                    <div className="h-full rounded-full bg-emerald-500 transition-all" style={{ width: `${bought.length ? (countedCount / bought.length) * 100 : 0}%` }} />
                </div>
            </div>
            <SearchInput value={search} onChange={setSearch} placeholder="Find a product" />
            {!q && (
                <div className="flex flex-wrap gap-2">
                    {chips.map((c) => (
                        <button key={c.key} aria-pressed={filter === c.key} onClick={() => setFilter(c.key)} className={`rounded-full px-3.5 py-1.5 text-sm font-medium ${filter === c.key ? 'bg-brand-600 text-white' : 'border border-gray-200 bg-white text-gray-600 hover:bg-gray-50'}`}>
                            {c.label}
                        </button>
                    ))}
                </div>
            )}

            {visible.length === 0 ? (
                <EmptyState icon={ClipboardList} text={q ? 'This warehouse keeps nothing by this name.' : filter === 'left' ? 'Everything is counted.' : 'Nothing to count.'} />
            ) : (
                <ul className="divide-y divide-gray-100 overflow-hidden rounded-2xl border border-gray-200 bg-white">
                    {visible.map((item) => {
                        const total = totals.get(item.id);
                        const done = counted.has(item.id);
                        return (
                            <li key={item.id}>
                                <button onClick={() => setOpenId(item.id)} className="flex min-h-14 w-full items-center gap-3 px-4 py-3 text-left hover:bg-gray-50 focus-visible:bg-gray-50 focus-visible:outline-none">
                                    <span className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full ${done ? 'bg-emerald-100 text-emerald-700' : 'border-2 border-gray-200'}`}>
                                        {done && <Check className="h-3.5 w-3.5" />}
                                    </span>
                                    <span className="min-w-0 flex-1">
                                        <span className="block truncate font-medium text-gray-900">{item.name}</span>
                                        {item.isRecipe && <span className="block truncate text-xs text-gray-500">{item.parts}</span>}
                                    </span>
                                    {total && <span className="shrink-0 font-semibold tabular-nums text-gray-900">{roundAmount(total.quantity)} <span className="font-normal text-gray-500">{total.unitSymbol}</span>
                                        {total.quantity % 1 !== 0 && item.contentQuantity && <span className="block text-right text-xs font-normal text-gray-500">{contentOf(item, total.quantity)}</span>}
                                    </span>}
                                </button>
                            </li>
                        );
                    })}
                </ul>
            )}

            {open && (
                <CountDialog
                    key={open.id}
                    tenantId={tenantId}
                    inventory={inventory}
                    item={open}
                    onChange={onChange}
                    onClose={() => { setOpenId(null); setSearch(''); }}
                />
            )}
        </div>
    );
}

import { useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Check, ChevronRight, ClipboardList, Plus } from 'lucide-react';
import type { Inventory, WarehouseItem } from '../../types/api';
import { roundAmount } from '../../utils/numbers';
import { ProductImage } from '../products/ProductImage';
import { EmptyState, SearchInput } from '../ui';
import { CountDialog } from './CountDialog';
import { contentOf, countedProducts, leftToCount } from './content';
import { openType, typeSeparator, type TypeGroup } from './typeGroups';

type Filter = 'all' | 'left' | 'counted' | 'recipes';
type View = 'name' | 'type';

const viewKey = 'efficio.inventory.view';
const savedView = (): View => {
    try { return localStorage.getItem(viewKey) === 'type' ? 'type' : 'name'; } catch { return 'name'; }
};
const saveView = (view: View) => {
    try { localStorage.setItem(viewKey, view); } catch { /* only a convenience */ }
};

const countLabel = (n: number) => `${n} product${n === 1 ? '' : 's'}`;

/** Find a product, by name or through its type, and enter how much there is. */
export function Counting({ tenantId, inventory, onChange }: { tenantId: string; inventory: Inventory; onChange: (next: Inventory) => void }) {
    const [search, setSearch] = useState('');
    const [filter, setFilter] = useState<Filter>('all');
    const [view, setView] = useState(savedView);
    const [openId, setOpenId] = useState<string | null>(null);
    // In the address, so that Back on a phone goes up a type and not out of the inventory.
    const [params, setParams] = useSearchParams();
    const path = params.get('type') ?? '';

    const goTo = (type: string) => setParams((now) => {
        const next = new URLSearchParams(now);
        if (type) next.set('type', type);
        else next.delete('type');
        return next;
    });
    const chooseView = (next: View) => {
        setView(next);
        saveView(next);
        if (path) goTo('');
    };

    const counted = countedProducts(inventory);
    const left = leftToCount(inventory);
    const bought = inventory.items.filter((i) => !i.isRecipe);
    const recipes = inventory.items.filter((i) => i.isRecipe);
    const countedCount = bought.length - left;
    const open = inventory.items.find((i) => i.id === openId);

    const q = search.trim().toLowerCase();
    const found = (i: WarehouseItem) => i.name.toLowerCase().includes(q)
        || [i.barcode, ...i.packages.map((p) => p.barcode)].some((code) => code?.toLowerCase() === q);
    // A search looks everywhere; the filters are for walking through the list.
    const visible = q ? inventory.items.filter(found)
        : filter === 'recipes' ? recipes
            : filter === 'left' ? bought.filter((i) => !counted.has(i.id))
                : filter === 'counted' ? bought.filter((i) => counted.has(i.id)) : bought;

    const chips: { key: Filter; label: string }[] = [
        { key: 'all', label: `All ${bought.length}` },
        { key: 'left', label: `Not counted ${left}` },
        { key: 'counted', label: `Counted ${countedCount}` },
        ...(recipes.length > 0 ? [{ key: 'recipes' as const, label: `Mixes and cocktails ${recipes.length}` }] : []),
    ];

    const byType = view === 'type' && !q && filter !== 'recipes';
    const shown = byType ? openType(visible, path) : { groups: [], items: visible };
    // How far each type is, whatever the filter leaves out of it.
    const whole = new Map(byType ? openType(bought, path).groups.map((g) => [g.path, g]) : []);

    return (
        <div className="space-y-4">
            <Progress counted={countedCount} total={bought.length} percent />
            <SearchInput value={search} onChange={setSearch} placeholder="Find a product" />
            {!q && (
                <div className="flex flex-wrap items-center justify-between gap-3">
                    <div className="flex flex-wrap gap-2">
                        {chips.map((c) => (
                            <button key={c.key} aria-pressed={filter === c.key} onClick={() => setFilter(c.key)} className={`rounded-full border px-3.5 py-1.5 text-sm font-medium ${filter === c.key ? 'border-brand-600 bg-brand-600 text-white' : 'border-gray-200 bg-white text-gray-600 hover:bg-gray-50'}`}>
                                {c.label}
                            </button>
                        ))}
                    </div>
                    {filter !== 'recipes' && (
                        <div role="group" aria-label="View" className="flex overflow-hidden rounded-full border border-gray-200 bg-white">
                            <ViewButton on={view === 'name'} onClick={() => chooseView('name')}>A–Z</ViewButton>
                            <ViewButton on={view === 'type'} onClick={() => chooseView('type')}>By type</ViewButton>
                        </div>
                    )}
                </div>
            )}

            {byType && path && <TypePath path={path} goTo={goTo} />}

            {shown.groups.length === 0 && shown.items.length === 0 ? (
                <EmptyState
                    icon={ClipboardList}
                    text={q ? 'This warehouse keeps nothing by this name.'
                        : filter === 'left' ? (byType && path ? 'Everything of this type is counted.' : 'Everything is counted.')
                            : filter === 'counted' ? 'Nothing is counted yet.' : 'Nothing to count.'}
                />
            ) : (
                <>
                    {shown.groups.length > 0 && (
                        <ul className="grid gap-3 sm:grid-cols-2">
                            {shown.groups.map((g) => (
                                <li key={g.path}>
                                    <TypeCard tenantId={tenantId} group={whole.get(g.path) ?? g} counted={counted} onOpen={() => goTo(g.path)} />
                                </li>
                            ))}
                        </ul>
                    )}
                    {shown.items.length > 0 && (
                        <ul className="divide-y divide-gray-100 overflow-hidden rounded-2xl border border-gray-200 bg-white">
                            {shown.items.map((item) => (
                                <li key={item.id}>
                                    <ProductRow item={item} inventory={inventory} done={counted.has(item.id)} showType={!byType} onOpen={() => setOpenId(item.id)} />
                                </li>
                            ))}
                        </ul>
                    )}
                </>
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

function Progress({ counted, total, percent = false }: { counted: number; total: number; percent?: boolean }) {
    const part = total ? (counted / total) * 100 : 0;
    return (
        <div>
            <div className="flex justify-between text-sm text-gray-600">
                <span>{counted} of {total} counted</span>
                {percent && <span className="tabular-nums">{Math.floor(part)}%</span>}
            </div>
            <div className="mt-1.5 h-2 overflow-hidden rounded-full bg-gray-200">
                <div className="h-full rounded-full bg-emerald-500 transition-all" style={{ width: `${part}%` }} />
            </div>
        </div>
    );
}

function ViewButton({ on, onClick, children }: { on: boolean; onClick: () => void; children: string }) {
    return (
        <button type="button" aria-pressed={on} onClick={onClick} className={`px-4 py-1.5 text-sm font-medium ${on ? 'bg-brand-600 text-white' : 'text-gray-600 hover:bg-gray-50'}`}>
            {children}
        </button>
    );
}

/** Where in the types we are, and the way back up. */
function TypePath({ path, goTo }: { path: string; goTo: (path: string) => void }) {
    const names = path.split(typeSeparator);
    return (
        <nav aria-label="Type" className="flex flex-wrap items-center gap-1 text-sm">
            <button type="button" onClick={() => goTo('')} className="rounded-lg px-2 py-1.5 font-medium text-brand-700 hover:bg-brand-50">All types</button>
            {names.map((name, i) => (
                <span key={i} className="flex items-center gap-1">
                    <ChevronRight className="h-4 w-4 text-gray-300" />
                    {i === names.length - 1
                        ? <span aria-current="page" className="px-2 py-1.5 font-semibold text-gray-900">{name}</span>
                        : <button type="button" onClick={() => goTo(names.slice(0, i + 1).join(typeSeparator))} className="rounded-lg px-2 py-1.5 font-medium text-brand-700 hover:bg-brand-50">{name}</button>}
                </span>
            ))}
        </nav>
    );
}

/** A type with the picture of its first product that has one. */
function TypeCard({ tenantId, group, counted, onOpen }: { tenantId: string; group: TypeGroup; counted: Set<string>; onOpen: () => void }) {
    const pictured = group.items.find((i) => i.imageVersion);
    return (
        <button type="button" onClick={onOpen} className="flex h-full w-full items-center gap-4 rounded-2xl border border-gray-200 bg-white p-4 text-left hover:border-gray-300 hover:shadow-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-300">
            {pictured && <ProductImage tenantId={tenantId} product={pictured} className="h-16 w-16" />}
            <span className="min-w-0 flex-1">
                <span className="block break-words font-semibold text-gray-900">{group.name}</span>
                <span className="mb-2 block text-sm text-gray-500">{countLabel(group.items.length)}</span>
                <Progress counted={group.items.filter((i) => counted.has(i.id)).length} total={group.items.length} />
            </span>
            <ChevronRight className="h-5 w-5 shrink-0 text-gray-400" />
        </button>
    );
}

function ProductRow({ item, inventory, done, showType, onOpen }: {
    item: WarehouseItem; inventory: Inventory; done: boolean; showType: boolean; onOpen: () => void;
}) {
    const total = inventory.totals.find((t) => t.productId === item.id);
    const detail = item.isRecipe ? item.parts : showType ? item.typeName : null;
    return (
        <button type="button" onClick={onOpen} className="flex min-h-14 w-full items-center gap-3 px-4 py-3 text-left hover:bg-gray-50 focus-visible:bg-gray-50 focus-visible:outline-none">
            <span className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full ${done ? 'bg-emerald-100 text-emerald-700' : 'border-2 border-gray-200'}`}>
                {done && <Check className="h-3.5 w-3.5" />}
            </span>
            <span className="min-w-0 flex-1">
                <span className="block break-words font-medium text-gray-900">{item.name}</span>
                {detail && <span className="block truncate text-xs text-gray-500">{detail}</span>}
            </span>
            {total ? (
                <span className="shrink-0 text-right font-semibold tabular-nums text-gray-900">
                    {roundAmount(total.quantity)} <span className="font-normal text-gray-500">{total.unitSymbol}</span>
                    {total.quantity % 1 !== 0 && item.contentQuantity && <span className="block text-xs font-normal text-gray-500">{contentOf(item, total.quantity)}</span>}
                </span>
            ) : !item.isRecipe && <span className="hidden shrink-0 text-sm text-gray-500 sm:block">Not counted</span>}
            <span className="inline-flex shrink-0 items-center gap-1.5 rounded-lg border border-gray-200 bg-white p-2 text-sm font-medium text-gray-900 sm:px-3 sm:py-1.5">
                <Plus className="h-4 w-4" /><span className="max-sm:sr-only">{done ? 'Add' : 'Count'}</span>
            </span>
        </button>
    );
}

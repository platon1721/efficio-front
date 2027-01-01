import { useState } from 'react';
import { flushSync } from 'react-dom';
import { useSearchParams } from 'react-router-dom';
import { Check, ChevronRight, ClipboardList, Plus, ScanBarcode } from 'lucide-react';
import type { WarehouseItem } from '../../types/api';
import { ProductImage } from '../products/ProductImage';
import { matchesName } from '../products/packages';
import { EmptyState, SearchInput } from '../ui';
import { ScanDialog } from './ScanDialog';
import { hasBarcode } from './content';
import { openType, typeSeparator, type TypeGroup } from './typeGroups';

/** A product in the list and how far its counting is. */
export interface CountRow {
    item: WarehouseItem;
    /** "partly": in some of the warehouses. */
    state: 'none' | 'partly' | 'done';
    /** How much there is so far. */
    amount?: string;
    /** Under the amount. */
    note?: string;
}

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
const doneIn = (rows: CountRow[]) => rows.filter((r) => r.state === 'done').length;

/** More than this is a search to narrow down, not a list to read. */
const maxOthers = 20;

/** What there is to count: found by name, barcode or type. */
export function CountList({ tenantId, products, recipes, others = [], othersTitle, onOpen }: {
    tenantId: string;
    products: CountRow[];
    /** Made of others: counted as what is in them. */
    recipes: CountRow[];
    /** The company's other products. Only a search or a barcode finds them; counting one adds it. */
    others?: WarehouseItem[];
    othersTitle?: string;
    /** With the code when it was scanned. */
    onOpen: (item: WarehouseItem, code?: string) => void;
}) {
    const [search, setSearch] = useState('');
    const [filter, setFilter] = useState<Filter>('all');
    const [view, setView] = useState(savedView);
    const [scanning, setScanning] = useState(false);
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
    const open = (item: WarehouseItem, code?: string) => {
        // At once: a phone opens its keyboard only for a field that gets the focus during the tap itself.
        flushSync(() => onOpen(item, code));
        setSearch('');
    };

    const everything = [...products, ...recipes];
    const done = doneIn(products);
    const q = search.trim().toLowerCase();
    // A search looks everywhere; the filters are for walking through the list.
    const visible = q ? everything.filter((r) => matchesName(r.item, q) || hasBarcode(r.item, q))
        : filter === 'recipes' ? recipes
            : filter === 'left' ? products.filter((r) => r.state !== 'done')
                : filter === 'counted' ? products.filter((r) => r.state === 'done') : products;

    const matching = q ? others.filter((i) => matchesName(i, q) || hasBarcode(i, q)) : [];

    const chips: { key: Filter; label: string; count: number }[] = [
        { key: 'all', label: 'All', count: products.length },
        { key: 'left', label: 'Not counted', count: products.length - done },
        { key: 'counted', label: 'Counted', count: done },
        ...(recipes.length > 0 ? [{ key: 'recipes' as const, label: 'Mixes', count: recipes.length }] : []),
    ];

    const byType = view === 'type' && !q && filter !== 'recipes';
    const shown = byType ? openType(visible, path) : { groups: [], items: visible };
    // How far each type is, whatever the filter leaves out of it.
    const whole = new Map(byType ? openType(products, path).groups.map((g) => [g.path, g]) : []);

    return (
        <div className="space-y-4">
            <Progress counted={done} total={products.length} percent />
            <div className="flex gap-2.5 *:first:min-w-0">
                <SearchInput value={search} onChange={setSearch} placeholder="Find a product" />
                <button type="button" onClick={() => setScanning(true)} className="inline-flex h-11 shrink-0 items-center gap-2 rounded-xl border border-gray-200 bg-white px-3.5 text-sm font-medium text-gray-900 hover:border-gray-300 hover:bg-gray-50">
                    <ScanBarcode className="h-5 w-5" /> Scan<span className="max-sm:hidden -ml-1">barcode</span>
                </button>
            </div>
            {!q && (
                <div className="flex flex-wrap items-center justify-between gap-2 sm:gap-3">
                    <div className="flex flex-wrap gap-1.5 sm:gap-2">
                        {chips.map((c) => (
                            <button key={c.key} aria-pressed={filter === c.key} onClick={() => setFilter(c.key)} className={`rounded-full border px-2.5 py-1.5 text-xs font-medium sm:px-3.5 sm:text-sm ${filter === c.key ? 'border-brand-600 bg-brand-600 text-white' : 'border-gray-200 bg-white text-gray-600 hover:bg-gray-50'}`}>
                                {c.label}<span className="max-sm:hidden"> {c.count}</span>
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

            {shown.groups.length === 0 && shown.items.length === 0 ? matching.length === 0 && (
                <EmptyState
                    icon={ClipboardList}
                    text={q ? 'Nothing here by this name.'
                        : filter === 'left' ? (byType && path ? 'Everything of this type is counted.' : 'Everything is counted.')
                            : filter === 'counted' ? 'Nothing is counted yet.' : 'Nothing to count.'}
                />
            ) : (
                <>
                    {shown.groups.length > 0 && (
                        <ul className="grid gap-3 sm:grid-cols-2">
                            {shown.groups.map((g) => (
                                <li key={g.path}><TypeCard tenantId={tenantId} group={whole.get(g.path) ?? g} onOpen={() => goTo(g.path)} /></li>
                            ))}
                        </ul>
                    )}
                    {shown.items.length > 0 && (
                        <ul className="divide-y divide-gray-100 overflow-hidden rounded-2xl border border-gray-200 bg-white">
                            {shown.items.map((row) => (
                                <li key={row.item.id}><ProductRow tenantId={tenantId} row={row} showType={!byType} onOpen={() => open(row.item)} /></li>
                            ))}
                        </ul>
                    )}
                </>
            )}

            {matching.length > 0 && (
                <section>
                    <h2 className="mb-2 text-sm font-semibold text-gray-700">{othersTitle}</h2>
                    <ul className="divide-y divide-gray-100 overflow-hidden rounded-2xl border border-dashed border-gray-300 bg-white">
                        {matching.slice(0, maxOthers).map((item) => (
                            <li key={item.id}><ProductRow tenantId={tenantId} row={{ item, state: 'none' }} showType adds onOpen={() => open(item)} /></li>
                        ))}
                    </ul>
                    {matching.length > maxOthers && <p className="mt-2 text-xs text-gray-500">And {matching.length - maxOthers} more. Type more of the name.</p>}
                </section>
            )}

            {scanning && (
                <ScanDialog
                    onCode={(code) => {
                        const found = [...everything.map((r) => r.item), ...others].find((i) => hasBarcode(i, code));
                        if (!found) return false;
                        setScanning(false);
                        open(found, code);
                        return true;
                    }}
                    onClose={() => setScanning(false)}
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
        <button type="button" aria-pressed={on} onClick={onClick} className={`px-3 py-1.5 text-xs font-medium sm:px-4 sm:text-sm ${on ? 'bg-brand-600 text-white' : 'text-gray-600 hover:bg-gray-50'}`}>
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
function TypeCard({ tenantId, group, onOpen }: { tenantId: string; group: TypeGroup<CountRow>; onOpen: () => void }) {
    const pictured = group.items.find((r) => r.item.imageVersion)?.item;
    return (
        <button type="button" onClick={onOpen} className="flex h-full w-full items-center gap-4 rounded-2xl border border-gray-200 bg-white p-4 text-left hover:border-gray-300 hover:shadow-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-300">
            {pictured && <ProductImage tenantId={tenantId} product={pictured} className="h-16 w-16" />}
            <span className="min-w-0 flex-1">
                <span className="block break-words font-semibold text-gray-900">{group.name}</span>
                <span className="mb-2 block text-sm text-gray-500">{countLabel(group.items.length)}</span>
                <Progress counted={doneIn(group.items)} total={group.items.length} />
            </span>
            <ChevronRight className="h-5 w-5 shrink-0 text-gray-400" />
        </button>
    );
}

const marks = {
    none: { label: 'Not counted', look: 'bg-gray-200' },
    partly: { label: 'Partly counted', look: 'border-2 border-dashed border-amber-500' },
    done: { label: 'Counted', look: 'border-2 border-emerald-600 text-emerald-600' },
};

export function CountMark({ state, small = false }: { state: CountRow['state']; small?: boolean }) {
    const { label, look } = marks[state];
    return (
        <span role="img" aria-label={label} className={`flex ${small ? 'h-5 w-5' : 'h-6 w-6'} shrink-0 items-center justify-center rounded-full ${look}`}>
            {state === 'done' && <Check className="h-3.5 w-3.5" strokeWidth={3} />}
        </span>
    );
}

function ProductRow({ tenantId, row: { item, state, amount, note }, showType, adds = false, onOpen }: { tenantId: string; row: CountRow; showType: boolean; adds?: boolean; onOpen: () => void }) {
    const detail = item.isRecipe ? item.parts : showType ? item.typeName : null;
    return (
        <button type="button" onClick={onOpen} className="flex min-h-16 w-full items-center gap-3 px-3 py-3 text-left hover:bg-gray-50 focus-visible:bg-gray-50 focus-visible:outline-none sm:px-4">
            {/* The picture finds the product, the mark on its corner tells how far it is. */}
            <span className="relative shrink-0">
                <ProductImage tenantId={tenantId} product={item} />
                <span className={state === 'none' ? 'sr-only' : 'absolute -bottom-1.5 -right-1.5 rounded-full bg-white p-0.5'}><CountMark state={state} small /></span>
            </span>
            <span className="min-w-0 flex-1">
                <span className="block break-words font-medium text-gray-900">{item.name}</span>
                {detail && <span className="line-clamp-2 text-xs text-gray-500">{detail}</span>}
            </span>
            <span className="shrink-0 text-right">
                {amount ? <span className="block text-sm font-semibold tabular-nums text-gray-900">{amount}</span>
                    : !item.isRecipe && !adds && <span className="block text-sm text-gray-700">Not counted</span>}
                {note && <span className="block text-xs tabular-nums text-gray-500">{note}</span>}
            </span>
            <span className="inline-flex shrink-0 items-center gap-1 rounded-lg border border-brand-200 bg-white px-2.5 py-1.5 text-sm font-medium text-brand-700">
                <Plus className="h-4 w-4" /> {adds ? 'Add & count' : 'Count'}
            </span>
        </button>
    );
}

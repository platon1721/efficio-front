import { useMemo, useState } from 'react';
import { ChevronRight, CookingPot, Layers, Package, Plus, SlidersHorizontal } from 'lucide-react';
import { useWarehouseAccess } from '../../access/useWarehouseAccess';
import { NoAccess } from '../../components/NoAccess';
import { ProductPicture } from '../../components/products/ProductPicture';
import { byId, recipeTotal, typeTree, withInnerTypes } from '../../components/products/productRules';
import { Dropdown, EmptyState, PrimaryButton, SearchInput, Toolbar } from '../../components/ui';
import type { Product, Unit } from '../../types/api';
import { formatAmount } from '../../utils/numbers';
import { ProductDialog } from './ProductDialog';
import { useProductData } from './useProductData';

type Shown = 'active' | 'inactive';
const shownOptions: { value: Shown; label: string }[] = [
    { value: 'active', label: 'In use' },
    { value: 'inactive', label: 'Not in use' },
];

const texts = {
    products: {
        icon: Package,
        add: 'Add product',
        empty: 'No products yet. Add what you buy; recipes are made of it.',
        emptyReadOnly: 'No products yet.',
        noMatch: 'No products match.',
    },
    recipes: {
        icon: CookingPot,
        add: 'Add recipe',
        empty: 'No recipes yet. Add the products first, then a cocktail or a mix made of them.',
        emptyReadOnly: 'No recipes yet.',
        noMatch: 'No recipes match.',
    },
};

/**
 * What the company buys, or on the other tab what it makes of it. Both are
 * products in the backend: a recipe is one that has components.
 */
export function ProductsPage({ kind }: { kind: 'products' | 'recipes' }) {
    const recipes = kind === 'recipes';
    const text = texts[kind];
    const { tenant, readsProducts, managesProducts } = useWarehouseAccess();
    const { products, types, units, isLoading, isError } = useProductData(readsProducts ? tenant?.tenantId : undefined);
    const [search, setSearch] = useState('');
    const [typeId, setTypeId] = useState('all');
    const [shown, setShown] = useState<Shown>('active');
    /** The product in the window, or "new". */
    const [open, setOpen] = useState<Product | 'new' | null>(null);

    const tree = useMemo(() => typeTree(types), [types]);
    const paths = useMemo(() => new Map(tree.map((n) => [n.type.id, n.path])), [tree]);

    if (!readsProducts || !tenant) return <NoAccess />;

    const q = search.trim().toLowerCase();
    const inTypes = typeId === 'all' ? null : withInnerTypes(types, typeId);
    const all = products.filter((p) => p.components.length > 0 === recipes);
    const visible = all.filter((p) =>
        p.isActive === (shown === 'active')
        && (!inTypes || (!!p.productTypeId && inTypes.has(p.productTypeId)))
        && (!q || p.name.toLowerCase().includes(q) || [p.barcode, ...p.packages.map((k) => k.barcode)].some((code) => code?.toLowerCase().includes(q))));

    return (
        <div className="space-y-5">
            <Toolbar>
                <SearchInput value={search} onChange={setSearch} placeholder={recipes ? 'Search by name' : 'Search by name or barcode'} />
                {types.length > 0 && (
                    <Dropdown
                        icon={<Layers className="h-4 w-4" />}
                        prefix="Type"
                        value={typeId}
                        options={[{ value: 'all', label: 'All' }, ...tree.map((n) => ({ value: n.type.id, label: n.path }))]}
                        onChange={setTypeId}
                    />
                )}
                <Dropdown icon={<SlidersHorizontal className="h-4 w-4" />} prefix="Show" value={shown} options={shownOptions} onChange={setShown} />
                {managesProducts && <PrimaryButton icon={Plus} onClick={() => setOpen('new')} disabled={isLoading || isError}>{text.add}</PrimaryButton>}
            </Toolbar>

            {isLoading ? (
                <p className="text-sm text-gray-500">Loading…</p>
            ) : isError ? (
                <EmptyState icon={text.icon} text="Couldn't load the list. Try again in a moment." />
            ) : visible.length === 0 ? (
                all.length === 0
                    ? <EmptyState icon={text.icon} text={managesProducts ? text.empty : text.emptyReadOnly} />
                    : <EmptyState icon={text.icon} text={text.noMatch} actionLabel="Clear filters" onAction={() => { setSearch(''); setTypeId('all'); setShown('active'); }} />
            ) : (
                <ul className="divide-y divide-gray-100 overflow-hidden rounded-2xl border border-gray-200 bg-white">
                    {visible.map((p) => (
                        <li key={p.id} className="flex items-center gap-4 pl-4 transition hover:bg-gray-50">
                            <ProductPicture tenantId={tenant.tenantId} product={p} onEdit={managesProducts ? () => setOpen(p) : undefined} onOpen={() => setOpen(p)} />
                            <button onClick={() => setOpen(p)} className="flex min-w-0 flex-1 items-center gap-4 self-stretch py-3 pr-4 text-left focus-visible:bg-gray-50 focus-visible:outline-none">
                                <span className="min-w-0 flex-1">
                                    <span className="block truncate font-medium text-gray-900">{p.name}</span>
                                    <span className="block truncate text-sm text-gray-500">
                                        {recipes ? describeRecipe(p, products, units) : (p.productTypeId && paths.get(p.productTypeId)) || 'No type'}
                                    </span>
                                </span>
                                <span className="hidden w-40 text-right text-sm text-gray-600 sm:block">
                                    <span className="block">{describeSize(p, units)}</span>
                                    {p.packages.length > 0 && (
                                        <span className="block truncate text-xs text-gray-400">
                                            {p.packages.map((k) => `${k.name} ${formatAmount(k.quantity)}`).join(', ')}
                                        </span>
                                    )}
                                </span>
                                <ChevronRight className="h-4 w-4 shrink-0 text-gray-300" />
                            </button>
                        </li>
                    ))}
                </ul>
            )}

            {open && (
                <ProductDialog
                    tenantId={tenant.tenantId}
                    kind={kind}
                    product={open === 'new' ? undefined : open}
                    products={products}
                    types={types}
                    units={units}
                    readOnly={!managesProducts}
                    onClose={() => setOpen(null)}
                />
            )}
        </div>
    );
}

/** "Gin 2 cl, Campari 2 cl, Vermouth 2 cl". */
function describeRecipe(recipe: Product, products: Product[], units: Unit[]) {
    const names = byId(products);
    const known = byId(units);
    return recipe.components
        .map((c) => `${names.get(c.productId)?.name ?? '?'} ${formatAmount(c.quantity)} ${known.get(c.unitId)?.symbol ?? ''}`)
        .join(', ');
}

/** "pcs · 70 cl": what it is counted in and how much one is. */
function describeSize(product: Product, units: Unit[]) {
    const known = byId(units);
    const holds = product.components.length > 0
        ? recipeTotal(product.components, units)
        : product.contentQuantity ? `${formatAmount(product.contentQuantity)} ${known.get(product.contentUnitId ?? '')?.symbol ?? ''}` : '';
    return [known.get(product.unitId)?.symbol, holds].filter(Boolean).join(' · ');
}

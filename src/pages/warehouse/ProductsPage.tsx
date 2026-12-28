import { useMemo, useState } from 'react';
import { ChevronRight, FlaskConical, Layers, Package, Plus, SlidersHorizontal } from 'lucide-react';
import { useWarehouseAccess } from '../../access/useWarehouseAccess';
import { NoAccess } from '../../components/NoAccess';
import { ProductImage } from '../../components/products/ProductImage';
import { byId, recipeTotal, typeTree, withInnerTypes } from '../../components/products/productRules';
import { Chip, Dropdown, EmptyState, PrimaryButton, SearchInput, Toolbar } from '../../components/ui';
import type { Product, Unit } from '../../types/api';
import { formatAmount } from '../../utils/numbers';
import { ProductDialog } from './ProductDialog';
import { useProductData } from './useProductData';

type Shown = 'active' | 'made' | 'inactive';
const shownOptions: { value: Shown; label: string }[] = [
    { value: 'active', label: 'In use' },
    { value: 'made', label: 'With a recipe' },
    { value: 'inactive', label: 'Not in use' },
];

/** All products of the company. Which of them a warehouse keeps is chosen in the warehouse. */
export function ProductsPage() {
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
    const visible = products.filter((p) =>
        (shown === 'inactive' ? !p.isActive : p.isActive && (shown === 'active' || p.components.length > 0))
        && (!inTypes || (!!p.productTypeId && inTypes.has(p.productTypeId)))
        && (!q || p.name.toLowerCase().includes(q) || (p.barcode ?? '').toLowerCase().includes(q)));

    return (
        <div className="space-y-5">
            <Toolbar>
                <SearchInput value={search} onChange={setSearch} placeholder="Search by name or barcode" />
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
                {managesProducts && <PrimaryButton icon={Plus} onClick={() => setOpen('new')} disabled={isLoading || isError}>Add product</PrimaryButton>}
            </Toolbar>

            {isLoading ? (
                <p className="text-sm text-gray-500">Loading…</p>
            ) : isError ? (
                <EmptyState icon={Package} text="Couldn't load the products. Try again in a moment." />
            ) : visible.length === 0 ? (
                products.length === 0
                    ? <EmptyState icon={Package} text={managesProducts ? 'No products yet. Add what you buy first, then recipes made of it.' : 'No products yet.'} />
                    : <EmptyState icon={Package} text="No products match." actionLabel="Clear filters" onAction={() => { setSearch(''); setTypeId('all'); setShown('active'); }} />
            ) : (
                <ul className="divide-y divide-gray-100 overflow-hidden rounded-2xl border border-gray-200 bg-white">
                    {visible.map((p) => (
                        <li key={p.id}>
                            <button onClick={() => setOpen(p)} className="flex w-full items-center gap-4 px-4 py-3 text-left transition hover:bg-gray-50 focus-visible:bg-gray-50 focus-visible:outline-none">
                                <ProductImage tenantId={tenant.tenantId} product={p} />
                                <span className="min-w-0 flex-1">
                                    <span className="block truncate font-medium text-gray-900">{p.name}</span>
                                    <span className="block truncate text-sm text-gray-500">{(p.productTypeId && paths.get(p.productTypeId)) || 'No type'}</span>
                                </span>
                                {p.components.length > 0 && <Chip icon={FlaskConical} tone="violet">Recipe</Chip>}
                                <span className="hidden w-32 text-right text-sm text-gray-600 sm:block">{describeSize(p, units)}</span>
                                <ChevronRight className="h-4 w-4 shrink-0 text-gray-300" />
                            </button>
                        </li>
                    ))}
                </ul>
            )}

            {open && (
                <ProductDialog
                    tenantId={tenant.tenantId}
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

/** "pcs · 70 cl": what it is counted in and how much one is. */
function describeSize(product: Product, units: Unit[]) {
    const known = byId(units);
    const holds = product.components.length > 0
        ? recipeTotal(product.components, units)
        : product.contentQuantity ? `${formatAmount(product.contentQuantity)} ${known.get(product.contentUnitId ?? '')?.symbol ?? ''}` : '';
    return [known.get(product.unitId)?.symbol, holds].filter(Boolean).join(' · ');
}

import { useMemo, useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Layers, Package, Plus, Warehouse as WarehouseIcon, X } from 'lucide-react';
import { toast } from 'sonner';
import { getApiError } from '../../api/client';
import { warehousesApi } from '../../api/warehouses';
import { ProductPicture } from '../../components/products/ProductPicture';
import { typeTree, withInnerTypes } from '../../components/products/productRules';
import { EmptyState, FormDialog, PrimaryButton, SearchInput, Toolbar, formInput } from '../../components/ui';
import type { Warehouse, WarehouseItem } from '../../types/api';
import { formatAmount } from '../../utils/numbers';
import { useProductData } from './useProductData';

/** The products a warehouse keeps. Other warehouses' products don't show here. */
export function WarehouseProducts({ tenantId, warehouse }: { tenantId: string; warehouse: Warehouse }) {
    const queryClient = useQueryClient();
    const [search, setSearch] = useState('');
    const [adding, setAdding] = useState(false);
    const queryKey = ['warehouse-products', tenantId, warehouse.id];
    const { data: items = [], isLoading, isError } = useQuery({
        queryKey,
        queryFn: () => warehousesApi.getProducts(tenantId, warehouse.id),
    });

    const q = search.trim().toLowerCase();
    const visible = items.filter((i) => !q || i.name.toLowerCase().includes(q) || i.typeName?.toLowerCase().includes(q)
        || [i.barcode, ...i.packages.map((p) => p.barcode)].some((code) => code?.toLowerCase().includes(q)));

    const remove = async (item: WarehouseItem) => {
        if (!confirm(`Take "${item.name}" off this warehouse? The product itself stays.`)) return;
        try {
            await warehousesApi.removeProduct(tenantId, warehouse.id, item.id);
            await queryClient.invalidateQueries({ queryKey });
        } catch (error) {
            toast.error(getApiError(error).detail ?? 'Failed');
        }
    };

    if (isLoading) return <p className="text-sm text-gray-500">Loading…</p>;
    if (isError) return <EmptyState icon={Package} text="Couldn't load the products. Try again in a moment." />;

    return (
        <div className="space-y-5">
            {(items.length > 0 || warehouse.canManage) && (
                <Toolbar>
                    <SearchInput value={search} onChange={setSearch} placeholder="Search by name, type or barcode" />
                    {warehouse.canManage && <PrimaryButton icon={Plus} onClick={() => setAdding(true)}>Add products</PrimaryButton>}
                </Toolbar>
            )}

            {visible.length === 0 ? (
                <EmptyState icon={Package} text={items.length > 0 ? 'No products match.' : warehouse.canManage ? 'Nothing here yet. Add the products this warehouse keeps.' : 'Nothing here yet.'} />
            ) : (
                <ul className="divide-y divide-gray-100 overflow-hidden rounded-2xl border border-gray-200 bg-white">
                    {visible.map((item) => (
                        <li key={item.id} className={`flex items-center gap-4 px-4 py-3 ${item.isActive ? '' : 'opacity-60'}`}>
                            <ProductPicture tenantId={tenantId} product={item} />
                            <span className="min-w-0 flex-1">
                                <span className="block truncate font-medium text-gray-900">{item.name}{!item.isActive && ' (not in use)'}</span>
                                <span className="block truncate text-sm text-gray-500">{item.typeName ?? 'No type'}</span>
                            </span>
                            <span className="hidden text-right text-sm text-gray-600 sm:block">
                                {[item.unitSymbol, ...item.packages.map((p) => `${p.name} ${formatAmount(p.quantity)}`)].join(' · ')}
                            </span>
                            {warehouse.canManage && (
                                <button aria-label={`Take ${item.name} off`} title="Take off this warehouse" onClick={() => void remove(item)} className="rounded p-1.5 text-gray-400 hover:bg-red-50 hover:text-red-600">
                                    <X className="h-4 w-4" />
                                </button>
                            )}
                        </li>
                    ))}
                </ul>
            )}

            {adding && (
                <AddProductsDialog
                    tenantId={tenantId}
                    warehouse={warehouse}
                    kept={new Set(items.map((i) => i.id))}
                    onAdded={() => queryClient.invalidateQueries({ queryKey })}
                    onClose={() => setAdding(false)}
                />
            )}
        </div>
    );
}

/** Pick from the company's products: by name, a whole type, or what another warehouse keeps. */
function AddProductsDialog({ tenantId, warehouse, kept, onAdded, onClose }: {
    tenantId: string; warehouse: Warehouse; kept: Set<string>; onAdded: () => Promise<unknown>; onClose: () => void;
}) {
    const { products, types, isLoading } = useProductData(tenantId);
    const { data: warehouses = [] } = useQuery({ queryKey: ['warehouses', tenantId], queryFn: () => warehousesApi.getAll(tenantId) });
    const [search, setSearch] = useState('');
    const [typeId, setTypeId] = useState('');
    const [fromId, setFromId] = useState('');
    const [chosen, setChosen] = useState<ReadonlySet<string>>(new Set());
    const [saving, setSaving] = useState(false);

    const { data: otherItems } = useQuery({
        queryKey: ['warehouse-products', tenantId, fromId],
        queryFn: () => warehousesApi.getProducts(tenantId, fromId),
        enabled: !!fromId,
    });

    const visible = useMemo(() => {
        const q = search.trim().toLowerCase();
        const inTypes = typeId ? withInnerTypes(types, typeId) : null;
        const inOther = fromId ? new Set(otherItems?.map((i) => i.id)) : null;
        return products.filter((p) => p.isActive && p.components.length === 0 && !kept.has(p.id)
            && (!q || p.name.toLowerCase().includes(q) || p.barcode === q)
            && (!inTypes || (!!p.productTypeId && inTypes.has(p.productTypeId)))
            && (!inOther || inOther.has(p.id)));
    }, [products, types, kept, search, typeId, fromId, otherItems]);
    const allChosen = visible.length > 0 && visible.every((p) => chosen.has(p.id));

    const toggle = (ids: string[], on: boolean) => setChosen((current) => {
        const next = new Set(current);
        ids.forEach((id) => (on ? next.add(id) : next.delete(id)));
        return next;
    });

    const save = async () => {
        setSaving(true);
        try {
            const { added } = await warehousesApi.addProducts(tenantId, warehouse.id, [...chosen]);
            toast.success(`${added} added`);
            await onAdded();
            onClose();
        } catch (error) {
            toast.error(getApiError(error).detail ?? 'Failed to add');
            setSaving(false);
        }
    };

    return (
        <FormDialog
            wide
            title={`Add products to ${warehouse.name}`}
            dirty={chosen.size > 0}
            canSave={chosen.size > 0}
            saving={saving}
            saveLabel={chosen.size > 0 ? `Add ${chosen.size}` : 'Add'}
            onSave={() => void save()}
            onClose={onClose}
        >
            <SearchInput value={search} onChange={setSearch} placeholder="Search by name" />
            <div className="grid gap-3 sm:grid-cols-2">
                <label className="flex items-center gap-2 text-sm text-gray-600">
                    <Layers className="h-4 w-4 shrink-0" />
                    <select aria-label="Type" value={typeId} onChange={(e) => setTypeId(e.target.value)} className={`${formInput} mt-0!`}>
                        <option value="">All types</option>
                        {typeTree(types).map((n) => <option key={n.type.id} value={n.type.id}>{n.path}</option>)}
                    </select>
                </label>
                <label className="flex items-center gap-2 text-sm text-gray-600">
                    <WarehouseIcon className="h-4 w-4 shrink-0" />
                    <select aria-label="Same as in" value={fromId} onChange={(e) => setFromId(e.target.value)} className={`${formInput} mt-0!`}>
                        <option value="">Any warehouse</option>
                        {warehouses.filter((w) => w.id !== warehouse.id).map((w) => (
                            <option key={w.id} value={w.id}>{w.parentName ? `${w.parentName} › ${w.name}` : w.name}</option>
                        ))}
                    </select>
                </label>
            </div>

            {isLoading ? <p className="text-sm text-gray-500">Loading…</p> : visible.length === 0 ? (
                <p className="rounded-xl bg-gray-50 px-4 py-6 text-center text-sm text-gray-500">
                    {products.length === 0 ? 'The company has no products yet. Add them on the Products tab.' : 'Nothing more to add here.'}
                </p>
            ) : (
                <div className="overflow-hidden rounded-xl border border-gray-200">
                    <label className="flex items-center gap-3 border-b border-gray-200 bg-gray-50 px-4 py-2.5 text-sm font-medium text-gray-700">
                        <input type="checkbox" checked={allChosen} onChange={(e) => toggle(visible.map((p) => p.id), e.target.checked)} className="h-4 w-4 accent-brand-600" />
                        All {visible.length} shown
                    </label>
                    <ul className="max-h-80 divide-y divide-gray-100 overflow-y-auto">
                        {visible.map((p) => (
                            <li key={p.id}>
                                <label className="flex cursor-pointer items-center gap-3 px-4 py-2 text-sm text-gray-900 hover:bg-gray-50">
                                    <input type="checkbox" checked={chosen.has(p.id)} onChange={(e) => toggle([p.id], e.target.checked)} className="h-4 w-4 accent-brand-600" />
                                    <span className="min-w-0 truncate">{p.name}</span>
                                </label>
                            </li>
                        ))}
                    </ul>
                </div>
            )}
        </FormDialog>
    );
}

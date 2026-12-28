import { useState, type ReactNode } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { Pencil, Plus, Trash2 } from 'lucide-react';
import { toast } from 'sonner';
import { getApiError } from '../../api/client';
import { productTypesApi, unitsApi } from '../../api/products';
import { useWarehouseAccess } from '../../access/useWarehouseAccess';
import { NoAccess } from '../../components/NoAccess';
import { typeTree, withInnerTypes } from '../../components/products/productRules';
import { FormDialog, formInput, formLabel } from '../../components/ui';
import type { ProductType, Unit, UnitDimension } from '../../types/api';
import { formatAmount, parseAmount } from '../../utils/numbers';
import { useProductData } from './useProductData';

/** What a size can be written in; the first is what it is stored in. */
const dimensions: Record<UnitDimension, { label: string; scales: { symbol: string; factor: number }[] }> = {
    Count: { label: 'Pieces', scales: [{ symbol: 'pieces', factor: 1 }] },
    Mass: { label: 'Weight', scales: [{ symbol: 'g', factor: 1 }, { symbol: 'kg', factor: 1000 }] },
    Volume: { label: 'Volume', scales: [{ symbol: 'ml', factor: 1 }, { symbol: 'l', factor: 1000 }] },
};

/** The scale that reads best: 40 ml, but 30 l rather than 30000 ml. */
function naturalScale(dimension: UnitDimension, size: number) {
    const { scales } = dimensions[dimension];
    return [...scales].reverse().find((s) => size >= s.factor) ?? scales[0];
}

function describeSize(unit: Unit) {
    if (unit.factor === 1) return unit.symbol;
    // A liter is said in milliliters: "l = 1 l" says nothing.
    const natural = naturalScale(unit.dimension, unit.factor);
    const scale = natural.factor === unit.factor ? dimensions[unit.dimension].scales[0] : natural;
    return `${unit.symbol} = ${formatAmount(unit.factor / scale.factor)} ${scale.symbol}`;
}

/** What products are sorted and measured by. */
export function ProductSetupPage() {
    const { tenant, managesProducts } = useWarehouseAccess();
    const tenantId = managesProducts ? tenant?.tenantId : undefined;
    const { types, units, isLoading } = useProductData(tenantId);
    const queryClient = useQueryClient();
    const [type, setType] = useState<Partial<ProductType> | null>(null);
    const [unit, setUnit] = useState<Partial<Unit> | null>(null);

    if (!tenantId) return <NoAccess />;
    if (isLoading) return <p className="text-sm text-gray-500">Loading…</p>;

    const refresh = () => Promise.all(['product-types', 'units'].map((key) => queryClient.invalidateQueries({ queryKey: [key, tenantId] })));
    const remove = async (name: string, act: () => Promise<void>) => {
        if (!confirm(`Delete "${name}"?`)) return;
        try {
            await act();
            toast.success('Deleted');
            await refresh();
        } catch (error) {
            toast.error(getApiError(error).detail ?? 'Failed to delete');
        }
    };

    return (
        <div className="grid items-start gap-6 lg:grid-cols-2">
            <Card title="Product types" hint="Types can be inside each other, e.g. Drinks › Alcohol › Beer." onAdd={() => setType({})} addLabel="Add type">
                {types.length === 0 && <li className="px-5 py-6 text-center text-sm text-gray-500">No types yet.</li>}
                {typeTree(types).map(({ type: t, depth }) => (
                    <Row
                        key={t.id}
                        name={t.name}
                        indent={depth}
                        onAddInside={() => setType({ parentTypeId: t.id })}
                        onEdit={() => setType(t)}
                        onDelete={() => void remove(t.name, () => productTypesApi.delete(tenantId, t.id))}
                    />
                ))}
            </Card>

            <Card title="Units" hint="Amounts convert between units of the same kind." onAdd={() => setUnit({})} addLabel="Add unit">
                {units.map((u) => (
                    <Row
                        key={u.id}
                        name={u.name}
                        detail={describeSize(u)}
                        onEdit={() => setUnit(u)}
                        onDelete={() => void remove(u.name, () => unitsApi.delete(tenantId, u.id))}
                    />
                ))}
            </Card>

            {type && <TypeDialog tenantId={tenantId} type={type} types={types} onSaved={refresh} onClose={() => setType(null)} />}
            {unit && <UnitDialog tenantId={tenantId} unit={unit} onSaved={refresh} onClose={() => setUnit(null)} />}
        </div>
    );
}

function Card({ title, hint, onAdd, addLabel, children }: { title: string; hint: string; onAdd: () => void; addLabel: string; children: ReactNode }) {
    return (
        <section className="overflow-hidden rounded-2xl border border-gray-200 bg-white">
            <div className="flex items-center justify-between gap-3 border-b border-gray-100 px-5 py-4">
                <div className="min-w-0">
                    <h2 className="font-semibold text-gray-900">{title}</h2>
                    <p className="text-xs text-gray-500">{hint}</p>
                </div>
                <button onClick={onAdd} className="inline-flex shrink-0 items-center gap-1.5 rounded-lg border border-gray-300 px-3 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50">
                    <Plus className="h-4 w-4" /> {addLabel}
                </button>
            </div>
            <ul className="divide-y divide-gray-50">{children}</ul>
        </section>
    );
}

function Row({ name, detail, indent = 0, onAddInside, onEdit, onDelete }: {
    name: string; detail?: string; indent?: number; onAddInside?: () => void; onEdit: () => void; onDelete: () => void;
}) {
    const button = 'rounded p-1.5 text-gray-400 hover:bg-gray-100 hover:text-gray-700';
    return (
        <li className="flex items-center gap-2 py-2 pr-3" style={{ paddingLeft: `${1.25 + indent * 1.25}rem` }}>
            <span className={`min-w-0 flex-1 truncate text-sm ${indent === 0 ? 'font-medium text-gray-900' : 'text-gray-700'}`}>{name}</span>
            {detail && <span className="text-sm text-gray-500">{detail}</span>}
            {onAddInside && <button aria-label={`Add a type inside ${name}`} title="Add a type inside" onClick={onAddInside} className={button}><Plus className="h-4 w-4" /></button>}
            <button aria-label={`Edit ${name}`} onClick={onEdit} className={button}><Pencil className="h-4 w-4" /></button>
            <button aria-label={`Delete ${name}`} onClick={onDelete} className="rounded p-1.5 text-gray-400 hover:bg-red-50 hover:text-red-600"><Trash2 className="h-4 w-4" /></button>
        </li>
    );
}

/** Saves, tells the result and closes; the window stays open when it fails. */
function useSave(onSaved: () => Promise<unknown>, onClose: () => void) {
    const [saving, setSaving] = useState(false);
    const save = async (act: () => Promise<unknown>) => {
        setSaving(true);
        try {
            await act();
            await onSaved();
            toast.success('Saved');
            onClose();
        } catch (error) {
            toast.error(getApiError(error).detail ?? 'Failed to save');
            setSaving(false);
        }
    };
    return { saving, save };
}

function TypeDialog({ tenantId, type, types, onSaved, onClose }: {
    tenantId: string; type: Partial<ProductType>; types: ProductType[]; onSaved: () => Promise<unknown>; onClose: () => void;
}) {
    const [name, setName] = useState(type.name ?? '');
    const [parentId, setParentId] = useState(type.parentTypeId ?? '');
    const { saving, save } = useSave(onSaved, onClose);
    const own = type.id ? withInnerTypes(types, type.id) : new Set<string>();
    const dirty = name !== (type.name ?? '') || parentId !== (type.parentTypeId ?? '');

    return (
        <FormDialog
            title={type.id ? 'Edit type' : 'New type'}
            dirty={dirty}
            canSave={dirty && !!name.trim()}
            saving={saving}
            onSave={() => void save(() => productTypesApi.save(tenantId, type.id, { name: name.trim(), parentTypeId: parentId || null }))}
            onClose={onClose}
        >
            <label className={formLabel}>
                Name
                <input autoFocus maxLength={128} value={name} onChange={(e) => setName(e.target.value)} className={formInput} />
            </label>
            <label className={formLabel}>
                Inside
                <select value={parentId} onChange={(e) => setParentId(e.target.value)} className={formInput}>
                    <option value="">Nothing, it is at the top</option>
                    {typeTree(types).filter((n) => !own.has(n.type.id)).map((n) => <option key={n.type.id} value={n.type.id}>{n.path}</option>)}
                </select>
            </label>
        </FormDialog>
    );
}

function UnitDialog({ tenantId, unit, onSaved, onClose }: {
    tenantId: string; unit: Partial<Unit>; onSaved: () => Promise<unknown>; onClose: () => void;
}) {
    const [initial] = useState(() => {
        const dimension: UnitDimension = unit.dimension ?? 'Count';
        const factor = unit.factor ?? 1;
        const scale = naturalScale(dimension, factor);
        return { name: unit.name ?? '', symbol: unit.symbol ?? '', dimension, size: formatAmount(factor / scale.factor), scale: scale.symbol };
    });
    const [f, setF] = useState(initial);
    const { scales } = dimensions[f.dimension];
    const scale = scales.find((s) => s.symbol === f.scale) ?? scales[0];
    const { saving, save } = useSave(onSaved, onClose);
    const size = parseAmount(f.size);
    const dirty = JSON.stringify(f) !== JSON.stringify(initial);

    return (
        <FormDialog
            title={unit.id ? 'Edit unit' : 'New unit'}
            dirty={dirty}
            canSave={dirty && !!f.name.trim() && !!f.symbol.trim() && size !== null}
            saving={saving}
            onSave={() => void save(() => unitsApi.save(tenantId, unit.id, { name: f.name.trim(), symbol: f.symbol.trim(), dimension: f.dimension, factor: Number((size! * scale.factor).toFixed(6)) }))}
            onClose={onClose}
        >
            <div className="grid grid-cols-3 gap-3">
                <label className={`${formLabel} col-span-2`}>
                    Name
                    <input autoFocus maxLength={64} value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} placeholder="e.g. Shot" className={formInput} />
                </label>
                <label className={formLabel}>
                    Short
                    <input maxLength={16} value={f.symbol} onChange={(e) => setF({ ...f, symbol: e.target.value })} placeholder="shot" className={formInput} />
                </label>
            </div>
            <label className={formLabel}>
                Measures
                <select value={f.dimension} onChange={(e) => {
                    const dimension = e.target.value as UnitDimension;
                    setF({ ...f, dimension, scale: dimensions[dimension].scales[0].symbol });
                }} className={formInput}>
                    {Object.entries(dimensions).map(([key, d]) => <option key={key} value={key}>{d.label}</option>)}
                </select>
            </label>
            <div>
                <span className={formLabel}>Size</span>
                <div className="mt-1 flex items-center gap-2 text-sm text-gray-600">
                    <span className="shrink-0">1 {f.symbol.trim() || 'unit'} =</span>
                    <input inputMode="decimal" aria-label="Size of the unit" value={f.size} onChange={(e) => setF({ ...f, size: e.target.value })} className={`${formInput} mt-0! w-28!`} />
                    {scales.length === 1 ? <span>{scale.symbol}</span> : (
                        <select aria-label="Size is in" value={scale.symbol} onChange={(e) => setF({ ...f, scale: e.target.value })} className={`${formInput} mt-0! w-20!`}>
                            {scales.map((s) => <option key={s.symbol} value={s.symbol}>{s.symbol}</option>)}
                        </select>
                    )}
                </div>
            </div>
        </FormDialog>
    );
}

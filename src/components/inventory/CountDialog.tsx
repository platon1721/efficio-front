import { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Box, GlassWater, Package, Scale, Trash2, Warehouse as WarehouseIcon, Wine, type LucideIcon } from 'lucide-react';
import { toast } from 'sonner';
import { getApiError } from '../../api/client';
import { inventoriesApi } from '../../api/warehouses';
import type { CountEntry, Inventory, WarehouseItem } from '../../types/api';
import { formatDateTime } from '../../utils/dateTime';
import { formatAmount, parseAmount, roundAmount } from '../../utils/numbers';
import { ProductImage } from '../products/ProductImage';
import { FormDialog } from '../ui';
import { AmountField } from './AmountField';
import { CountMark } from './CountList';
import { contentOf, describeAmount, packageOf } from './content';

/** One place to enter an amount: cl, a bottle or one of its variants, a case. */
interface Field {
    key: string;
    title: string;
    hint?: string;
    icon: LucideIcon;
    /** The main unit, added up on a calculator. The others are counted one by one. */
    unit?: string;
    entry: Omit<CountEntry, 'quantity'>;
    /** How much of the product's own unit one of these is. Unknown for a mix, which is measured by what is in it. */
    inOwn?: number;
}

function fieldsOf(item: WarehouseItem): Field[] {
    const [own, ...others] = item.units;
    const variants = item.packages.filter((p) => p.isVariant);
    // The rest is measured in what the bottle says (cl); other units would only be more to choose from.
    const measured = others.find((u) => u.symbol === item.contentUnitSymbol) ?? (item.isRecipe ? others.find((u) => u.symbol === 'cl') ?? others[0] : undefined);
    const isDrink = ['ml', 'cl', 'dl', 'l'].includes(measured?.symbol ?? '');
    const pieceIcon = isDrink ? Wine : Box;
    const sizeOf = (quantity?: number | null) => (quantity ? `${formatAmount(quantity)} ${item.contentUnitSymbol} each` : undefined);

    const loose: Field[] = measured ? [{
        key: 'measured',
        title: item.isRecipe ? measured.symbol : `Opened ${item.unitSymbol}`,
        hint: item.isRecipe ? undefined : 'What is left in them',
        icon: isDrink ? GlassWater : Scale,
        unit: measured.symbol,
        entry: { unitId: measured.id },
        inOwn: !item.isRecipe && item.contentQuantity ? 1 / item.contentQuantity : undefined,
    }] : [];
    // Each full bottle is one of the variants, if there are any.
    const pieces: Field[] = variants.length > 0
        ? variants.map((p) => ({
            key: `p-${p.name}`, title: p.name, hint: sizeOf(p.contentQuantity ?? item.contentQuantity), icon: pieceIcon,
            entry: { package: p.name }, inOwn: p.quantity,
        }))
        : own ? [{
            key: 'own',
            ...(measured && !item.isRecipe ? { title: `Full ${own.symbol}`, hint: sizeOf(item.contentQuantity) } : { title: own.symbol, unit: own.symbol }),
            icon: pieceIcon, entry: { unitId: own.id }, inOwn: 1,
        }] : [];
    const packages: Field[] = item.packages.filter((p) => !p.isVariant).map((p) => ({
        key: `p-${p.name}`, title: p.name, hint: `${formatAmount(p.quantity)} ${item.unitSymbol} each`, icon: Package,
        entry: { package: p.name }, inOwn: p.quantity,
    }));

    // The main unit first: what is in the bottles if they have a size, otherwise the pieces. A mix is made in pieces.
    return item.isRecipe ? [...pieces, ...loose, ...packages] : [...loose, ...pieces, ...packages];
}

/** On a phone the keyboard would cover the window as soon as it opens. */
const hasKeyboard = () => window.matchMedia('(pointer: fine)').matches;

/** A warehouse the product can be counted in, with what is counted there so far. */
export interface CountPlace {
    /** The inventory of that warehouse. */
    inventoryId: string;
    name: string;
    department?: string | null;
    counted: boolean;
    quantity?: number | null;
    /** The warehouse doesn't keep the product yet; counting it there adds it. */
    adds?: boolean;
}

/** Enter how much there is of one product, and see what has been entered. With several warehouses, first where. */
export function CountDialog({ tenantId, item, code, places, suggested, onChange, onClose }: {
    tenantId: string;
    item: WarehouseItem;
    /** The barcode it was found by: a case's code starts in the field for cases. */
    code?: string;
    places: CountPlace[];
    /** Chosen to begin with, if it keeps the product. */
    suggested?: string;
    onChange: (next: Inventory) => void;
    onClose: () => void;
}) {
    const queryClient = useQueryClient();
    const fields = fieldsOf(item);
    const scanned = packageOf(item, code);
    const first = scanned ? `p-${scanned.name}` : fields[0]?.key;
    const [placeId, setPlaceId] = useState(() =>
        (places.find((p) => p.inventoryId === suggested && (!p.adds || places.every((x) => x.adds))) ?? places.find((p) => !p.counted && !p.adds) ?? places.find((p) => !p.adds) ?? places[0]).inventoryId);
    const [values, setValues] = useState<Record<string, string>>({});
    const [saving, setSaving] = useState(false);
    const place = places.find((p) => p.inventoryId === placeId) ?? places[0];

    // Who entered what; the page of a single warehouse has it already.
    const { data: inventory } = useQuery({
        queryKey: ['inventory', tenantId, place.inventoryId],
        queryFn: () => inventoriesApi.get(tenantId, place.inventoryId),
        retry: false,
    });

    const typed = fields.filter((f) => (values[f.key] ?? '').trim() !== '');
    const amountOf = (f: Field) => parseAmount(values[f.key]) ?? 0;
    const wrong = typed.filter((f) => parseAmount(values[f.key]) === null && !/^0+$/.test(values[f.key].trim()));
    const sum = typed.length > 0 && wrong.length === 0 && typed.every((f) => f.inOwn !== undefined)
        ? Number(typed.reduce((all, f) => all + amountOf(f) * f.inOwn!, 0).toFixed(6)) : null;
    const adding = sum === null ? null : describeAmount(item, sum);
    const content = sum === null ? '' : contentOf(item, sum);
    const size = item.contentQuantity ? `${formatAmount(item.contentQuantity)} ${item.contentUnitSymbol} / ${item.unitSymbol}` : undefined;
    const entries = inventory?.entries.filter((e) => e.productId === item.id) ?? [];
    const enteredItself = inventory ? entries.some((e) => !e.fromRecipe) : place.counted;

    const run = async (work: () => Promise<Inventory>, close: boolean) => {
        setSaving(true);
        try {
            const next = await work();
            queryClient.setQueryData(['inventory', tenantId, next.id], next);
            onChange(next);
            if (close) onClose();
            else setSaving(false);
        } catch (error) {
            toast.error(getApiError(error).detail ?? 'Failed to save');
            setSaving(false);
        }
    };
    const count = (list: CountEntry[]) => void run(async () => {
        const next = await inventoriesApi.count(tenantId, place.inventoryId, item.id, list, place.adds);
        if (place.adds) {
            toast.success(`${item.name} added to ${place.name}`);
            for (const key of ['other-products', 'warehouses', 'warehouse-products']) void queryClient.invalidateQueries({ queryKey: [key, tenantId] });
        }
        return next;
    }, true);

    return (
        <FormDialog
            title="Add count"
            dirty={typed.length > 0}
            canSave={typed.length > 0 && wrong.length === 0}
            saving={saving}
            saveLabel="Add count"
            onSave={() => count(typed.map((f) => ({ ...f.entry, quantity: amountOf(f) })))}
            onClose={onClose}
            footer={!item.isRecipe && !place.adds && !enteredItself && typed.length === 0 && (
                <button type="button" disabled={saving} onClick={() => count([{ unitId: item.units[0].id, quantity: 0 }])} className="rounded-lg px-3 py-2 text-sm font-medium text-gray-600 hover:bg-gray-100">
                    None left
                </button>
            )}
        >
            <div className="flex items-center gap-4">
                {(scanned?.imageVersion || item.imageVersion) && <ProductImage tenantId={tenantId} product={item} variant={scanned} className="h-20 w-20" />}
                <div className="min-w-0">
                    <p className="break-words text-lg font-semibold text-gray-900">{item.name}{scanned?.isVariant && ` · ${scanned.name}`}</p>
                    <p className="text-sm text-gray-500">
                        {[item.typeName, size].filter(Boolean).join(' · ')}
                    </p>
                    {item.isRecipe && <p className="text-sm text-gray-500">Counted as what is in it: {item.parts}.</p>}
                </div>
            </div>

            {places.length > 1 && (
                <fieldset className="space-y-2">
                    <legend className="mb-2 text-sm font-semibold text-gray-900">Select warehouse</legend>
                    {places.map((p) => {
                        const on = p === place;
                        return (
                            <label key={p.inventoryId} className={`flex cursor-pointer items-center gap-2.5 rounded-xl border-2 px-3 py-2.5 has-focus-visible:ring-4 has-focus-visible:ring-brand-100 ${on ? 'border-brand-600 bg-brand-50' : 'border-gray-200 hover:bg-gray-50'}`}>
                                <input type="radio" name="place" checked={on} onChange={() => setPlaceId(p.inventoryId)} className="sr-only" />
                                <CountMark state={p.counted ? 'done' : 'none'} />
                                <WarehouseIcon className="h-5 w-5 shrink-0 text-amber-600" />
                                <span className="min-w-0 flex-1">
                                    <span className="block break-words text-sm font-semibold text-gray-900">{p.name}</span>
                                    {p.department && <span className="block break-words text-xs text-gray-500">{p.department}</span>}
                                </span>
                                <span className="shrink-0 text-sm text-gray-600">{p.adds ? 'Not here yet' : p.quantity != null ? describeAmount(item, p.quantity).main : p.counted ? 'Counted' : 'Not counted'}</span>
                            </label>
                        );
                    })}
                </fieldset>
            )}

            {place.adds && (
                <p className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-2.5 text-sm text-amber-900">
                    {place.name} doesn't keep this product yet. It is added there when you save the count.
                </p>
            )}

            <div className="space-y-4 sm:space-y-3">
                {fields.map((f) => (
                    <AmountField
                        key={f.key}
                        title={f.title}
                        hint={f.hint}
                        icon={f.icon}
                        unit={f.unit}
                        product={item.name}
                        detail={size}
                        value={values[f.key] ?? ''}
                        wrong={wrong.includes(f)}
                        autoFocus={f.key === first && hasKeyboard()}
                        onChange={(value) => setValues((v) => ({ ...v, [f.key]: value }))}
                    />
                ))}
            </div>
            {typed.length > 0 && (
                <div role="status" className="rounded-xl bg-brand-50 px-4 py-3">
                    <p className="text-sm text-gray-600">Adding to {place.name}</p>
                    {adding && (
                        <p className="flex items-baseline justify-between gap-4 tabular-nums">
                            <span className="text-2xl font-bold text-brand-800">{adding.main}</span>
                            <span className="text-gray-500">{adding.also ?? (content !== adding.main ? content : '')}</span>
                        </p>
                    )}
                </div>
            )}

            {entries.length > 0 && (
                <div className="border-t border-gray-100 pt-4">
                    <p className="mb-2 text-sm font-medium text-gray-700">Entered{places.length > 1 && ` in ${place.name}`}</p>
                    <ul className="space-y-1.5">
                        {entries.map((e) => (
                            <li key={e.id} className="flex items-center gap-2 text-sm">
                                <span className="min-w-0 flex-1 truncate text-gray-700">
                                    {e.fromRecipe
                                        ? `${contentOf(item, e.quantity) || `${roundAmount(e.quantity)} ${item.unitSymbol}`} from ${formatAmount(e.enteredQuantity)} ${e.enteredUnit} of ${e.fromRecipe}`
                                        : `${formatAmount(e.enteredQuantity)} ${e.enteredUnit}`}
                                    <span className="text-gray-400"> · {e.enteredBy ?? '—'}, {formatDateTime(e.enteredAt)}</span>
                                </span>
                                {e.canRemove && (
                                    <button type="button" aria-label={`Remove ${formatAmount(e.enteredQuantity)} ${e.enteredUnit}`} disabled={saving} onClick={() => void run(() => inventoriesApi.removeEntry(tenantId, place.inventoryId, e.id), false)} className="rounded p-1.5 text-gray-400 hover:bg-red-50 hover:text-red-600">
                                        <Trash2 className="h-4 w-4" />
                                    </button>
                                )}
                            </li>
                        ))}
                    </ul>
                </div>
            )}
        </FormDialog>
    );
}

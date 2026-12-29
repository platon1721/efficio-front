import { useState } from 'react';
import { Trash2 } from 'lucide-react';
import { toast } from 'sonner';
import { getApiError } from '../../api/client';
import { inventoriesApi } from '../../api/warehouses';
import type { CountEntry, Inventory, WarehouseItem } from '../../types/api';
import { formatDateTime } from '../../utils/dateTime';
import { formatAmount, parseAmount, roundAmount } from '../../utils/numbers';
import { FormDialog, formInput } from '../ui';
import { contentOf } from './content';

/** One place to type an amount: packages, the product's own unit, and a measured rest such as an open bottle. */
interface Field {
    key: string;
    label: string;
    hint?: string;
    entry: Omit<CountEntry, 'quantity'>;
}

function fieldsOf(item: WarehouseItem): Field[] {
    const [own, ...others] = item.units;
    // The rest is measured in what the bottle says (cl); other units would only be more to choose from.
    const measured = others.find((u) => u.symbol === item.contentUnitSymbol) ?? (item.isRecipe ? others.find((u) => u.symbol === 'cl') ?? others[0] : undefined);
    return [
        ...item.packages.map((p) => ({ key: `p-${p.name}`, label: p.name, hint: `${formatAmount(p.quantity)} ${item.unitSymbol}`, entry: { package: p.name } })),
        ...(own ? [{ key: 'own', label: own.symbol, entry: { unitId: own.id } }] : []),
        ...(measured ? [{ key: 'measured', label: measured.symbol, hint: item.isRecipe ? 'mixed already' : 'an open one', entry: { unitId: measured.id } }] : []),
    ];
}

/** Enter how much there is of one product, and see what has been entered. */
export function CountDialog({ tenantId, inventory, item, onChange, onClose }: {
    tenantId: string;
    inventory: Inventory;
    item: WarehouseItem;
    onChange: (next: Inventory) => void;
    onClose: () => void;
}) {
    const fields = fieldsOf(item);
    const [values, setValues] = useState<Record<string, string>>({});
    const [saving, setSaving] = useState(false);

    const typed = fields.filter((f) => (values[f.key] ?? '').trim() !== '');
    const wrong = typed.filter((f) => parseAmount(values[f.key]) === null && !/^0+$/.test(values[f.key].trim()));
    const entries = inventory.entries.filter((e) => e.productId === item.id);
    const total = inventory.totals.find((t) => t.productId === item.id);

    const run = async (work: () => Promise<Inventory>, close: boolean) => {
        setSaving(true);
        try {
            onChange(await work());
            if (close) onClose();
            else setSaving(false);
        } catch (error) {
            toast.error(getApiError(error).detail ?? 'Failed to save');
            setSaving(false);
        }
    };
    const count = (list: CountEntry[]) => void run(() => inventoriesApi.count(tenantId, inventory.id, item.id, list), true);

    return (
        <FormDialog
            title={inventory.shared ? `${item.name} · ${inventory.warehouseName}` : item.name}
            dirty={typed.length > 0}
            canSave={typed.length > 0 && wrong.length === 0}
            saving={saving}
            saveLabel="Add"
            onSave={() => count(typed.map((f) => ({ ...f.entry, quantity: parseAmount(values[f.key]) ?? 0 })))}
            onClose={onClose}
            footer={!item.isRecipe && !entries.some((e) => !e.fromRecipe) && typed.length === 0 && (
                <button type="button" disabled={saving} onClick={() => count([{ unitId: item.units[0].id, quantity: 0 }])} className="rounded-lg px-3 py-2 text-sm font-medium text-gray-600 hover:bg-gray-100">
                    None left
                </button>
            )}
        >
            {item.isRecipe && <p className="text-sm text-gray-500">Counted as what is in it: {item.parts}.</p>}
            <div className="space-y-3">
                {fields.map((f, index) => (
                    <label key={f.key} className="flex items-center gap-3">
                        <input
                            inputMode="decimal"
                            autoFocus={index === 0}
                            placeholder="0"
                            value={values[f.key] ?? ''}
                            onChange={(e) => setValues((v) => ({ ...v, [f.key]: e.target.value }))}
                            aria-label={f.label}
                            aria-invalid={wrong.includes(f)}
                            className={`${formInput} mt-0! w-28! text-right text-lg! ${wrong.includes(f) ? 'border-red-400!' : ''}`}
                        />
                        <span className="text-sm font-medium text-gray-900">{f.label} {f.hint && <span className="font-normal text-gray-500">({f.hint})</span>}</span>
                    </label>
                ))}
            </div>

            {entries.length > 0 && (
                <div className="border-t border-gray-100 pt-4">
                    {total && <p className="mb-2 text-sm text-gray-600">So far: <span className="font-semibold text-gray-900">{roundAmount(total.quantity)} {total.unitSymbol}</span>{item.contentQuantity ? ` (${contentOf(item, total.quantity)})` : ''}</p>}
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
                                    <button type="button" aria-label={`Remove ${formatAmount(e.enteredQuantity)} ${e.enteredUnit}`} disabled={saving} onClick={() => void run(() => inventoriesApi.removeEntry(tenantId, inventory.id, e.id), false)} className="rounded p-1.5 text-gray-400 hover:bg-red-50 hover:text-red-600">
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

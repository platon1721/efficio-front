import { useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { ArrowLeft, Check, ClipboardList, FileSpreadsheet, Lock, Trash2, UserPlus } from 'lucide-react';
import { toast } from 'sonner';
import { getApiError } from '../../api/client';
import { inventoriesApi, warehousesApi } from '../../api/warehouses';
import { CountDialog } from '../../components/inventory/CountDialog';
import { contentOf } from '../../components/inventory/content';
import { PeoplePicker } from '../../components/tasks/PeoplePicker';
import { EmptyState, FormDialog, IconButton, SearchInput } from '../../components/ui';
import type { Inventory, WarehouseItem } from '../../types/api';
import { formatDateTime } from '../../utils/dateTime';
import { download } from '../../utils/download';
import { roundAmount } from '../../utils/numbers';

type Filter = 'all' | 'left' | 'recipes';

/**
 * One inventory. While open: find a product, enter how much there is; others
 * count at the same time. Once completed: the amounts and the Excel file.
 * Made for a phone in a cellar first. It has a page of its own because the
 * people asked to help may have no other right in the warehouse.
 */
export function InventoryPage() {
    const { tenantId, inventoryId } = useParams<{ tenantId: string; inventoryId: string }>();
    const navigate = useNavigate();
    const queryClient = useQueryClient();
    const [people, setPeople] = useState(false);
    const [busy, setBusy] = useState(false);
    const queryKey = ['inventory', tenantId, inventoryId];

    const { data: inventory, isLoading } = useQuery({
        queryKey,
        queryFn: () => inventoriesApi.get(tenantId!, inventoryId!),
        // The others are counting too.
        refetchInterval: (query) => (query.state.data?.isCompleted ? false : 10_000),
        retry: false,
    });

    if (isLoading) return <p className="text-sm text-gray-500">Loading…</p>;
    if (!inventory || !tenantId) return <EmptyState icon={ClipboardList} text="This inventory isn't here, or you don't have access to it." />;

    const show = (next: Inventory) => {
        queryClient.setQueryData(queryKey, next);
        void queryClient.invalidateQueries({ queryKey: ['inventories', tenantId, inventory.warehouseId] });
    };
    const act = async (work: () => Promise<void>) => {
        setBusy(true);
        try {
            await work();
        } catch (error) {
            toast.error(getApiError(error).detail ?? 'Failed');
        } finally {
            setBusy(false);
        }
    };

    // Gin that came in only as a part of a mix still has its bottles to count.
    const counted = new Set(inventory.entries.filter((e) => !e.fromRecipe).map((e) => e.productId));
    const left = inventory.items.filter((i) => !i.isRecipe && !counted.has(i.id)).length;

    const complete = () => {
        const warning = left > 0 ? `${left} ${left === 1 ? 'product is' : 'products are'} not counted. ` : '';
        if (!confirm(`${warning}Complete the inventory? The amounts can't be changed afterwards.`)) return;
        void act(async () => { show(await inventoriesApi.complete(tenantId, inventory.id)); toast.success('Inventory completed'); });
    };
    const cancel = () => {
        if (!confirm('Delete this inventory with everything counted in it?')) return;
        void act(async () => {
            await inventoriesApi.cancel(tenantId, inventory.id);
            await queryClient.invalidateQueries({ queryKey: ['inventories', tenantId, inventory.warehouseId] });
            navigate(`/warehouse/${inventory.warehouseId}?tab=inventories`);
        });
    };

    return (
        <div className="mx-auto max-w-3xl space-y-5">
            <div className="flex items-start gap-2">
                {inventory.canManage && (
                    <button aria-label="Back to the warehouse" onClick={() => navigate(`/warehouse/${inventory.warehouseId}?tab=inventories`)} className="rounded-lg p-2 text-gray-400 hover:bg-gray-100 hover:text-gray-700">
                        <ArrowLeft className="h-5 w-5" />
                    </button>
                )}
                <div className="min-w-0 flex-1">
                    <h1 className="truncate text-xl font-bold text-gray-900">{inventory.warehouseName}</h1>
                    <p className="text-sm text-gray-500">
                        {inventory.number} · {inventory.isCompleted
                            ? `completed ${formatDateTime(inventory.completedAt)}${inventory.completedBy ? ` by ${inventory.completedBy}` : ''}`
                            : `open since ${formatDateTime(inventory.startedAt)}`}
                    </p>
                    {inventory.comment && <p className="text-sm text-gray-500">{inventory.comment}</p>}
                    {inventory.participants.length > 0 && <p className="mt-1 text-xs text-gray-500">Helping: {inventory.participants.map((p) => p.name).join(', ')}</p>}
                </div>
                {inventory.canManage && !inventory.isCompleted && (
                    <>
                        <IconButton title="Who helps" onClick={() => setPeople(true)}><UserPlus className="h-5 w-5" /></IconButton>
                        <IconButton title="Delete inventory" danger disabled={busy} onClick={cancel}><Trash2 className="h-5 w-5" /></IconButton>
                    </>
                )}
            </div>

            {inventory.isCompleted
                ? <Result tenantId={tenantId} inventory={inventory} busy={busy} act={act} />
                : <Counting tenantId={tenantId} inventory={inventory} left={left} counted={counted} onChange={show} />}

            {inventory.canManage && !inventory.isCompleted && inventory.entries.length > 0 && (
                <button disabled={busy} onClick={complete} className="flex w-full items-center justify-center gap-2 rounded-xl bg-brand-gradient px-5 py-3 text-sm font-semibold text-white shadow-sm hover:brightness-110 disabled:opacity-50">
                    <Lock className="h-4 w-4" /> Complete inventory
                </button>
            )}

            {people && <PeopleDialog tenantId={tenantId} inventory={inventory} onSaved={show} onClose={() => setPeople(false)} />}
        </div>
    );
}

function Counting({ tenantId, inventory, left, counted, onChange }: {
    tenantId: string; inventory: Inventory; left: number; counted: Set<string>; onChange: (next: Inventory) => void;
}) {
    const [search, setSearch] = useState('');
    const [filter, setFilter] = useState<Filter>('all');
    const [openId, setOpenId] = useState<string | null>(null);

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

function Result({ tenantId, inventory, busy, act }: {
    tenantId: string; inventory: Inventory; busy: boolean; act: (work: () => Promise<void>) => Promise<void>;
}) {
    return (
        <div className="space-y-4">
            {inventory.canManage && (
                <button
                    disabled={busy}
                    onClick={() => void act(async () => download(await inventoriesApi.getExcel(tenantId, inventory.id), `${inventory.number}.xlsx`))}
                    className="inline-flex items-center gap-2 rounded-xl bg-brand-gradient px-5 py-3 text-sm font-semibold text-white shadow-sm hover:brightness-110 disabled:opacity-50"
                >
                    <FileSpreadsheet className="h-4 w-4" /> Download Excel
                </button>
            )}
            <ul className="divide-y divide-gray-100 overflow-hidden rounded-2xl border border-gray-200 bg-white">
                {inventory.totals.map((t) => (
                    <li key={t.productId} className="flex items-center justify-between gap-4 px-4 py-3">
                        <span className="min-w-0 truncate font-medium text-gray-900">{t.name}</span>
                        <span className="shrink-0 font-semibold tabular-nums text-gray-900">{roundAmount(t.quantity)} <span className="font-normal text-gray-500">{t.unitSymbol}</span></span>
                    </li>
                ))}
            </ul>
        </div>
    );
}

function PeopleDialog({ tenantId, inventory, onSaved, onClose }: {
    tenantId: string; inventory: Inventory; onSaved: (next: Inventory) => void; onClose: () => void;
}) {
    const initial = inventory.participants.map((p) => p.id);
    const [people, setPeople] = useState(initial);
    const [saving, setSaving] = useState(false);
    const { data: options = [] } = useQuery({
        queryKey: ['warehouse-people', tenantId, inventory.warehouseId],
        queryFn: () => warehousesApi.getPeople(tenantId, inventory.warehouseId),
    });
    const dirty = people.length !== initial.length || people.some((id) => !initial.includes(id));

    const save = async () => {
        setSaving(true);
        try {
            onSaved(await inventoriesApi.setParticipants(tenantId, inventory.id, people));
            onClose();
        } catch (error) {
            toast.error(getApiError(error).detail ?? 'Failed to save');
            setSaving(false);
        }
    };

    return (
        <FormDialog title="Who helps" dirty={dirty} canSave={dirty} saving={saving} onSave={() => void save()} onClose={onClose}>
            <p className="text-sm text-gray-500">People you add get a message. What someone has counted stays when you take them off.</p>
            <PeoplePicker options={options} value={people} onChange={setPeople} />
        </FormDialog>
    );
}

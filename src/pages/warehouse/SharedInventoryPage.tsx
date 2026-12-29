import { useState } from 'react';
import { useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { ArrowLeft, ClipboardList, FileSpreadsheet, Files, Lock, Trash2, UserPlus, Warehouse as WarehouseIcon } from 'lucide-react';
import { toast } from 'sonner';
import { getApiError } from '../../api/client';
import { inventoriesApi, sharedInventoriesApi } from '../../api/warehouses';
import { Counting } from '../../components/inventory/Counting';
import { SharedCounting } from '../../components/inventory/SharedCounting';
import { PeopleDialog } from '../../components/inventory/PeopleDialog';
import { contentOf, excelName, hasMixedSizes, isCountedEverywhere, notCountedWarning } from '../../components/inventory/content';
import { EmptyState, IconButton, SearchInput } from '../../components/ui';
import type { SharedInventory, SharedInventoryPart, SharedInventoryProduct } from '../../types/api';
import { formatDateTime } from '../../utils/dateTime';
import { download } from '../../utils/download';
import { roundAmount } from '../../utils/numbers';

/**
 * Several warehouses counted together. "All warehouses" adds them up; choosing
 * one is where the counting is done, and it stays chosen until another is.
 */
export function SharedInventoryPage() {
    const { tenantId, inventoryId } = useParams<{ tenantId: string; inventoryId: string }>();
    const [params, setParams] = useSearchParams();
    const navigate = useNavigate();
    const queryClient = useQueryClient();
    const [people, setPeople] = useState(false);
    const [busy, setBusy] = useState(false);
    const queryKey = ['shared-inventory', tenantId, inventoryId];

    const { data: shared, isLoading } = useQuery({
        queryKey,
        queryFn: () => sharedInventoriesApi.get(tenantId!, inventoryId!),
        // The others are counting too.
        refetchInterval: (query) => (query.state.data?.isCompleted ? false : 10_000),
        retry: false,
    });

    if (isLoading) return <p className="text-sm text-gray-500">Loading…</p>;
    if (!shared || !tenantId) return <EmptyState icon={ClipboardList} text="This inventory isn't here, or you don't have access to it." />;

    const chosen = shared.parts.find((p) => p.inventoryId === params.get('w'));
    const choose = (id?: string) => setParams(id ? { w: id } : {}, { replace: true });
    const refreshLists = () => Promise.all([['inventories', tenantId], ['inventory', tenantId], ['warehouses', tenantId]]
        .map((key) => queryClient.invalidateQueries({ queryKey: key })));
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

    const total = shared.products.length;
    const counted = shared.products.filter(isCountedEverywhere).length;

    const complete = () => {
        if (!confirm(`${notCountedWarning(total - counted)}Complete the inventory in all ${shared.parts.length} warehouses? The amounts can't be changed afterwards.`)) return;
        void act(async () => {
            queryClient.setQueryData(queryKey, await sharedInventoriesApi.complete(tenantId, shared.id));
            await refreshLists();
            choose();
            toast.success('Inventory completed');
        });
    };
    const cancel = () => {
        if (!confirm(`Delete this inventory with everything counted in its ${shared.parts.length} warehouses?`)) return;
        void act(async () => {
            await sharedInventoriesApi.cancel(tenantId, shared.id);
            navigate('/warehouse/inventories');
            await refreshLists();
        });
    };

    return (
        <div className="mx-auto max-w-5xl space-y-5">
            <div className="flex items-start gap-2">
                {shared.canManage && (
                    <button aria-label="Back to inventories" onClick={() => navigate('/warehouse/inventories')} className="rounded-lg p-2 text-gray-400 hover:bg-gray-100 hover:text-gray-700">
                        <ArrowLeft className="h-5 w-5" />
                    </button>
                )}
                <div className="min-w-0 flex-1">
                    <h1 className="break-words text-xl font-bold text-gray-900">{shared.name}</h1>
                    <p className="text-sm text-gray-500">
                        {shared.number} · {shared.isCompleted
                            ? `completed ${formatDateTime(shared.completedAt)}${shared.completedBy ? ` by ${shared.completedBy}` : ''}`
                            : `open since ${formatDateTime(shared.startedAt)}`}
                    </p>
                    {shared.comment && <p className="text-sm text-gray-500">{shared.comment}</p>}
                    {shared.participants.length > 0 && <p className="mt-1 text-xs text-gray-500">Helping: {shared.participants.map((p) => p.name).join(', ')}</p>}
                </div>
                {shared.canManage && !shared.isCompleted && (
                    <>
                        <IconButton title="Who helps" onClick={() => setPeople(true)}><UserPlus className="h-5 w-5" /></IconButton>
                        <IconButton title="Delete inventory" danger disabled={busy} onClick={cancel}><Trash2 className="h-5 w-5" /></IconButton>
                    </>
                )}
            </div>

            <div role="group" aria-label="Warehouse" className="grid grid-cols-3 gap-2 sm:flex sm:flex-wrap">
                <PartButton on={!chosen} label="All warehouses" detail={shared.isCompleted ? undefined : `${counted} of ${total}`} onClick={() => choose()} />
                {shared.parts.map((p) => (
                    <PartButton
                        key={p.inventoryId}
                        on={chosen === p}
                        label={p.warehouseName}
                        place={p.departmentName}
                        detail={shared.isCompleted ? undefined : `${p.countedProducts} of ${p.productCount}`}
                        onClick={() => choose(p.inventoryId)}
                    />
                ))}
            </div>

            {!shared.isCompleted
                ? chosen
                    ? <CountPart key={chosen.inventoryId} tenantId={tenantId} part={chosen} onChange={() => void queryClient.invalidateQueries({ queryKey })} />
                    : <SharedCounting tenantId={tenantId} shared={shared} onChange={() => void queryClient.invalidateQueries({ queryKey })} />
                : <Overview shared={shared} parts={chosen ? [chosen] : shared.parts} choose={choose} />}

            {shared.canManage && shared.isCompleted && <ExcelButtons tenantId={tenantId} shared={shared} busy={busy} act={act} />}
            {shared.canManage && !shared.isCompleted && !chosen && shared.parts.some((p) => p.hasEntries) && (
                <button disabled={busy} onClick={complete} className="flex w-full items-center justify-center gap-2 rounded-xl bg-brand-gradient px-5 py-3 text-sm font-semibold text-white shadow-sm hover:brightness-110 disabled:opacity-50">
                    <Lock className="h-4 w-4" /> Complete inventory
                </button>
            )}

            {people && (
                <PeopleDialog
                    tenantId={tenantId}
                    warehouseId={shared.parts[0].warehouseId}
                    participants={shared.participants}
                    onSave={async (ids) => {
                        queryClient.setQueryData(queryKey, await sharedInventoriesApi.setParticipants(tenantId, shared.id, ids));
                        await refreshLists();
                    }}
                    onClose={() => setPeople(false)}
                />
            )}
        </div>
    );
}

function PartButton({ on, label, place, detail, onClick }: { on: boolean; label: string; place?: string | null; detail?: string; onClick: () => void }) {
    return (
        <button
            type="button"
            aria-pressed={on}
            onClick={onClick}
            className={`min-w-0 max-w-full rounded-xl border px-3 py-2 text-left align-top sm:px-3.5 ${on ? 'border-brand-600 bg-brand-600 text-white' : 'border-gray-200 bg-white text-gray-900 hover:bg-gray-50'}`}
        >
            <span className="line-clamp-2 break-words text-sm font-semibold">{label}</span>
            {(place || detail) && <span className={`block truncate text-xs ${on ? 'text-white/80' : 'text-gray-500'}`}>
                {place && <span className={detail ? 'max-sm:hidden' : ''}>{place}{detail && ' · '}</span>}{detail}
            </span>}
        </button>
    );
}

/** Counting in one of the warehouses. */
function CountPart({ tenantId, part, onChange }: { tenantId: string; part: SharedInventoryPart; onChange: () => void }) {
    const queryClient = useQueryClient();
    const queryKey = ['inventory', tenantId, part.inventoryId];
    const { data: inventory, isLoading } = useQuery({
        queryKey,
        queryFn: () => inventoriesApi.get(tenantId, part.inventoryId),
        refetchInterval: 10_000,
        retry: false,
    });

    if (isLoading) return <p className="text-sm text-gray-500">Loading…</p>;
    if (!inventory) return <EmptyState icon={ClipboardList} text="Couldn't load this warehouse. Try again in a moment." />;
    return (
        <div className="space-y-4">
            {/* In view while scrolling: the amounts go to this warehouse. */}
            <p className="sticky top-18 z-10 flex items-center gap-2 rounded-xl border border-amber-200 bg-amber-50 px-4 py-2.5 text-sm text-amber-900">
                <WarehouseIcon className="h-5 w-5 shrink-0 text-amber-600" />
                <span className="min-w-0 truncate">Counting in <span className="font-semibold">{part.warehouseName}</span></span>
            </p>
            <Counting tenantId={tenantId} inventory={inventory} onChange={(next) => { queryClient.setQueryData(queryKey, next); onChange(); }} />
        </div>
    );
}

/** Every product with its amount in each warehouse, and all together. */
function Overview({ shared, parts, choose }: { shared: SharedInventory; parts: SharedInventoryPart[]; choose: (id: string) => void }) {
    const [search, setSearch] = useState('');
    const q = search.trim().toLowerCase();
    const ids = new Set(parts.map((p) => p.inventoryId));
    const products = shared.products.filter((p) => p.name.toLowerCase().includes(q) && p.quantities.some((x) => ids.has(x.inventoryId)));
    const several = parts.length > 1;

    const NotCounted = <span className="text-xs text-gray-400">not counted</span>;
    const amountIn = (product: SharedInventoryProduct, part: SharedInventoryPart) => {
        const found = product.quantities.find((x) => x.inventoryId === part.inventoryId);
        if (!found) return '—'; // doesn't keep it
        return found.quantity == null ? NotCounted : <Amount product={product} quantity={found.quantity} />;
    };
    const totalOf = (p: SharedInventoryProduct) => {
        if (p.quantities.every((x) => x.quantity == null)) return NotCounted;
        const total = several ? p.total : p.quantities.find((x) => ids.has(x.inventoryId))?.quantity ?? 0;
        return <Amount product={p} quantity={total} />;
    };

    return (
        <div className="space-y-4">
            <SearchInput value={search} onChange={setSearch} placeholder="Find a product" />
            {products.length === 0 ? <EmptyState icon={ClipboardList} text={q ? 'No products match.' : 'Nothing here.'} /> : (
                <>
                    <ul className={`divide-y divide-gray-100 overflow-hidden rounded-2xl border border-gray-200 bg-white ${several ? 'lg:hidden' : ''}`}>
                        {products.map((p) => (
                            <li key={p.productId} className="px-4 py-3">
                                <div className="flex items-baseline justify-between gap-4">
                                    <span className="min-w-0 break-words font-medium text-gray-900">{p.name}</span>
                                    <span className="shrink-0 text-right font-semibold tabular-nums text-gray-900">{totalOf(p)}</span>
                                </div>
                                {several && p.detail && <p className="mt-0.5 text-xs text-gray-500">{p.detail}</p>}
                                {several && (
                                    <ul className="mt-1.5 space-y-1 text-xs text-gray-500">
                                        {parts.filter((part) => p.quantities.some((x) => x.inventoryId === part.inventoryId)).map((part) => (
                                            <li key={part.inventoryId} className="flex items-baseline justify-between gap-4">
                                                <span className="min-w-0 break-words">{part.warehouseName}</span>
                                                <span className="shrink-0 text-right tabular-nums text-gray-700">{amountIn(p, part)}</span>
                                            </li>
                                        ))}
                                    </ul>
                                )}
                            </li>
                        ))}
                    </ul>
                    {several && (
                        <div className="hidden overflow-x-auto rounded-2xl border border-gray-200 bg-white lg:block">
                            <table className="w-full text-sm">
                                <thead className="border-b border-gray-200 bg-gray-50 text-gray-600">
                                    <tr>
                                        <th className="px-4 py-3 text-left font-medium">Product</th>
                                        {parts.map((part) => (
                                            <th key={part.inventoryId} className="px-4 py-3 text-right font-medium">
                                                <button type="button" onClick={() => choose(part.inventoryId)} className="text-right hover:text-brand-700 hover:underline">{part.warehouseName}</button>
                                                {part.departmentName && <span className="block text-xs font-normal text-gray-400">{part.departmentName}</span>}
                                            </th>
                                        ))}
                                        <th className="px-4 py-3 text-right font-semibold text-gray-900">Total</th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-gray-100">
                                    {products.map((p) => (
                                        <tr key={p.productId}>
                                            <td className="px-4 py-3">
                                                <span className="block font-medium text-gray-900">{p.name}</span>
                                                {p.typeName && <span className="block text-xs text-gray-500">{p.typeName}</span>}
                                                {p.detail && <span className="block text-xs text-gray-500">{p.detail}</span>}
                                            </td>
                                            {parts.map((part) => <td key={part.inventoryId} className="whitespace-nowrap px-4 py-3 text-right tabular-nums text-gray-700">{amountIn(p, part)}</td>)}
                                            <td className="whitespace-nowrap px-4 py-3 text-right font-semibold tabular-nums text-gray-900">{totalOf(p)}</td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    )}
                </>
            )}
        </div>
    );
}

/** As in the Excel file: what is in the pieces, and under it how many there are. Bottles of different sizes don't add up to a number. */
function Amount({ product, quantity }: { product: SharedInventoryProduct; quantity: number }) {
    const pieces = `${roundAmount(quantity)} ${product.unitSymbol}`;
    const content = contentOf(product.item, quantity);
    return (
        <>
            <span className="block">{content || pieces}</span>
            {content && !hasMixedSizes(product.item) && <span className="block text-xs font-normal text-gray-500">{pieces}</span>}
        </>
    );
}

function ExcelButtons({ tenantId, shared, busy, act }: {
    tenantId: string; shared: SharedInventory; busy: boolean; act: (work: () => Promise<void>) => Promise<void>;
}) {
    return (
        <div className="space-y-2">
            <div className="flex flex-wrap gap-3">
                <button
                    disabled={busy}
                    onClick={() => void act(async () => download(await sharedInventoriesApi.getExcel(tenantId, shared.id), excelName(shared.number, shared.name)))}
                    className="inline-flex items-center gap-2 rounded-xl bg-brand-gradient px-5 py-3 text-sm font-semibold text-white shadow-sm hover:brightness-110 disabled:opacity-50"
                >
                    <FileSpreadsheet className="h-4 w-4" /> Download Excel
                </button>
                <button
                    disabled={busy}
                    onClick={() => void act(async () => {
                        for (const p of shared.parts) download(await inventoriesApi.getExcel(tenantId, p.inventoryId), excelName(p.number, p.departmentName, p.warehouseName));
                    })}
                    className="inline-flex items-center gap-2 rounded-xl border border-gray-300 bg-white px-5 py-3 text-sm font-semibold text-gray-700 hover:bg-gray-50 disabled:opacity-50"
                >
                    <Files className="h-4 w-4" /> A file for each warehouse
                </button>
            </div>
            <p className="text-xs text-gray-500">The first has everything together on one sheet and each warehouse on its own.</p>
        </div>
    );
}

import { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { ArrowLeft, ClipboardList, FileSpreadsheet, Lock, Trash2, UserPlus } from 'lucide-react';
import { toast } from 'sonner';
import { getApiError } from '../../api/client';
import { inventoriesApi } from '../../api/warehouses';
import { Counting } from '../../components/inventory/Counting';
import { PeopleDialog } from '../../components/inventory/PeopleDialog';
import { excelName, leftToCount, notCountedWarning } from '../../components/inventory/content';
import { EmptyState, IconButton } from '../../components/ui';
import type { Inventory } from '../../types/api';
import { formatDateTime } from '../../utils/dateTime';
import { download } from '../../utils/download';
import { roundAmount } from '../../utils/numbers';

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

    const complete = () => {
        if (!confirm(`${notCountedWarning(leftToCount(inventory))}Complete the inventory? The amounts can't be changed afterwards.`)) return;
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
        <div className="mx-auto max-w-5xl space-y-5">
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
                    {inventory.name && <p className="text-sm font-medium text-gray-700">{inventory.name}</p>}
                    {inventory.shared && (
                        <p className="text-sm text-gray-500">
                            Part of {inventory.shared.canOpen
                                ? <Link to={`/inventories/${tenantId}/shared/${inventory.shared.id}?w=${inventory.id}`} className="font-medium text-brand-700 hover:underline">{inventory.shared.name}</Link>
                                : <span className="font-medium">{inventory.shared.name}</span>}, completed together with it.
                        </p>
                    )}
                    {inventory.comment && <p className="text-sm text-gray-500">{inventory.comment}</p>}
                    {inventory.participants.length > 0 && <p className="mt-1 text-xs text-gray-500">Helping: {inventory.participants.map((p) => p.name).join(', ')}</p>}
                </div>
                {inventory.canManage && !inventory.isCompleted && (
                    <>
                        <IconButton title="Who helps" onClick={() => setPeople(true)}><UserPlus className="h-5 w-5" /></IconButton>
                        {!inventory.shared && <IconButton title="Delete inventory" danger disabled={busy} onClick={cancel}><Trash2 className="h-5 w-5" /></IconButton>}
                    </>
                )}
            </div>

            {inventory.isCompleted
                ? <Result tenantId={tenantId} inventory={inventory} busy={busy} act={act} />
                : <Counting tenantId={tenantId} inventory={inventory} onChange={show} />}

            {inventory.canManage && !inventory.isCompleted && !inventory.shared && inventory.entries.length > 0 && (
                <button disabled={busy} onClick={complete} className="flex w-full items-center justify-center gap-2 rounded-xl bg-brand-gradient px-5 py-3 text-sm font-semibold text-white shadow-sm hover:brightness-110 disabled:opacity-50">
                    <Lock className="h-4 w-4" /> Complete inventory
                </button>
            )}

            {people && (
                <PeopleDialog
                    tenantId={tenantId}
                    warehouseId={inventory.warehouseId}
                    participants={inventory.participants}
                    onSave={async (ids) => show(await inventoriesApi.setParticipants(tenantId, inventory.id, ids))}
                    onClose={() => setPeople(false)}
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
                    onClick={() => void act(async () => download(await inventoriesApi.getExcel(tenantId, inventory.id), excelName(inventory.number, inventory.warehouseName)))}
                    className="inline-flex items-center gap-2 rounded-xl bg-brand-gradient px-5 py-3 text-sm font-semibold text-white shadow-sm hover:brightness-110 disabled:opacity-50"
                >
                    <FileSpreadsheet className="h-4 w-4" /> Download Excel
                </button>
            )}
            <ul className="divide-y divide-gray-100 overflow-hidden rounded-2xl border border-gray-200 bg-white">
                {inventory.totals.map((t) => (
                    <li key={t.productId} className="flex items-center justify-between gap-4 px-4 py-3">
                        <span className="min-w-0">
                            <span className="block break-words font-medium text-gray-900">{t.name}</span>
                            {t.detail && <span className="block text-xs text-gray-500">{t.detail}</span>}
                        </span>
                        <span className="shrink-0 text-right tabular-nums">
                            <span className="block font-semibold text-gray-900">{t.content ?? `${roundAmount(t.quantity)} ${t.unitSymbol}`}</span>
                            {t.content && !t.mixedSizes && <span className="block text-xs text-gray-500">{roundAmount(t.quantity)} {t.unitSymbol}</span>}
                        </span>
                    </li>
                ))}
            </ul>
        </div>
    );
}

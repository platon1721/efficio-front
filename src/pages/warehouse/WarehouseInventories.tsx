import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { ChevronRight, ClipboardList, Lock, Plus } from 'lucide-react';
import { toast } from 'sonner';
import { getApiError } from '../../api/client';
import { warehousesApi } from '../../api/warehouses';
import { PeoplePicker } from '../../components/tasks/PeoplePicker';
import { EmptyState, FormDialog, PrimaryButton, formInput, formLabel } from '../../components/ui';
import type { Warehouse } from '../../types/api';
import { formatDateTime } from '../../utils/dateTime';

/** The inventories of a warehouse, the open one first. */
export function WarehouseInventories({ tenantId, warehouse }: { tenantId: string; warehouse: Warehouse }) {
    const navigate = useNavigate();
    const [starting, setStarting] = useState(false);
    const { data: inventories = [], isLoading, isError } = useQuery({
        queryKey: ['inventories', tenantId, warehouse.id],
        queryFn: () => warehousesApi.getInventories(tenantId, warehouse.id),
    });

    if (isLoading) return <p className="text-sm text-gray-500">Loading…</p>;
    if (isError) return <EmptyState icon={ClipboardList} text="Couldn't load the inventories. Try again in a moment." />;

    const hasOpen = inventories.some((i) => !i.isCompleted);
    return (
        <div className="space-y-5">
            {warehouse.canManage && !hasOpen && (
                <PrimaryButton icon={Plus} onClick={() => setStarting(true)}>Start inventory</PrimaryButton>
            )}

            {inventories.length === 0 ? (
                <EmptyState icon={ClipboardList} text={warehouse.canManage ? 'No inventories yet.' : 'No inventories you help with.'} />
            ) : (
                <ul className="divide-y divide-gray-100 overflow-hidden rounded-2xl border border-gray-200 bg-white">
                    {inventories.map((i) => (
                        <li key={i.id}>
                            <button onClick={() => navigate(`/inventories/${tenantId}/${i.id}`)} className="flex w-full items-center gap-4 px-4 py-3.5 text-left hover:bg-gray-50 focus-visible:bg-gray-50 focus-visible:outline-none">
                                <span className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${i.isCompleted ? 'bg-gray-100 text-gray-500' : 'bg-emerald-50 text-emerald-700'}`}>
                                    {i.isCompleted ? <Lock className="h-4 w-4" /> : <ClipboardList className="h-5 w-5" />}
                                </span>
                                <span className="min-w-0 flex-1">
                                    <span className="block truncate font-medium text-gray-900">{i.number}{i.comment && ` · ${i.comment}`}</span>
                                    <span className="block truncate text-sm text-gray-500">
                                        {i.isCompleted ? `Completed ${formatDateTime(i.completedAt)}` : `Open since ${formatDateTime(i.startedAt)}`} · {i.countedProducts} counted
                                    </span>
                                </span>
                                <ChevronRight className="h-4 w-4 shrink-0 text-gray-300" />
                            </button>
                        </li>
                    ))}
                </ul>
            )}

            {starting && <StartDialog tenantId={tenantId} warehouse={warehouse} onClose={() => setStarting(false)} />}
        </div>
    );
}

function StartDialog({ tenantId, warehouse, onClose }: { tenantId: string; warehouse: Warehouse; onClose: () => void }) {
    const navigate = useNavigate();
    const queryClient = useQueryClient();
    const [people, setPeople] = useState<string[]>([]);
    const [comment, setComment] = useState('');
    const [saving, setSaving] = useState(false);
    const { data: options = [] } = useQuery({
        queryKey: ['warehouse-people', tenantId, warehouse.id],
        queryFn: () => warehousesApi.getPeople(tenantId, warehouse.id),
    });

    const start = async () => {
        setSaving(true);
        try {
            const inventory = await warehousesApi.startInventory(tenantId, warehouse.id, people, comment.trim() || undefined);
            await queryClient.invalidateQueries({ queryKey: ['inventories', tenantId, warehouse.id] });
            navigate(`/inventories/${tenantId}/${inventory.id}`);
        } catch (error) {
            toast.error(getApiError(error).detail ?? 'Failed to start');
            setSaving(false);
        }
    };

    return (
        <FormDialog
            title={`Inventory of ${warehouse.name}`}
            dirty={people.length > 0 || !!comment}
            canSave
            saving={saving}
            saveLabel="Start"
            onSave={() => void start()}
            onClose={onClose}
        >
            <div>
                <span className={formLabel}>Who helps <span className="font-normal text-gray-400">(optional)</span></span>
                <p className="mb-2 text-xs text-gray-500">They get a message and can count in this inventory only.</p>
                <PeoplePicker options={options} value={people} onChange={setPeople} />
            </div>
            <label className={formLabel}>
                Comment <span className="font-normal text-gray-400">(optional)</span>
                <input maxLength={500} value={comment} onChange={(e) => setComment(e.target.value)} placeholder="e.g. End of December" className={formInput} />
            </label>
        </FormDialog>
    );
}

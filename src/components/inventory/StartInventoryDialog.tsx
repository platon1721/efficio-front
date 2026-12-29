import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Building2, Warehouse as WarehouseIcon } from 'lucide-react';
import { toast } from 'sonner';
import { getApiError } from '../../api/client';
import { inventoriesApi, warehousesApi } from '../../api/warehouses';
import type { Warehouse } from '../../types/api';
import { PeoplePicker } from '../tasks/PeoplePicker';
import { FormDialog, formInput, formLabel } from '../ui';
import { groupByOwner, type WarehouseNode } from '../warehouse/warehouseTree';

/** Why it can't be counted now, if it can't. */
const obstacleOf = (w: Warehouse) =>
    !w.canManage ? 'run by someone else' : w.hasOpenInventory ? 'being counted already' : w.productCount === 0 ? 'keeps no products' : null;

const thisMonth = () => new Date().toLocaleDateString('en-GB', { month: 'long', year: 'numeric' });

/** Start counting one warehouse, or several together, whatever departments they are in. */
export function StartInventoryDialog({ tenantId, warehouses, suggested, onClose }: {
    tenantId: string;
    warehouses: Warehouse[];
    /** Chosen to begin with, e.g. those counted together last time. */
    suggested: string[];
    onClose: () => void;
}) {
    const navigate = useNavigate();
    const queryClient = useQueryClient();
    const [initial] = useState(() => suggested.filter((id) => warehouses.some((w) => w.id === id && !obstacleOf(w))));
    const [chosen, setChosen] = useState(initial);
    const [name, setName] = useState(thisMonth);
    const [people, setPeople] = useState<string[]>([]);
    const [comment, setComment] = useState('');
    const [saving, setSaving] = useState(false);

    const runs = warehouses.find((w) => w.canManage)?.id;
    const { data: options = [] } = useQuery({
        queryKey: ['warehouse-people', tenantId, runs],
        queryFn: () => warehousesApi.getPeople(tenantId, runs!),
        enabled: !!runs,
    });
    const shared = chosen.length > 1;
    const toggle = (id: string) => setChosen((now) => (now.includes(id) ? now.filter((x) => x !== id) : [...now, id]));

    const start = async () => {
        setSaving(true);
        try {
            const started = await inventoriesApi.start(tenantId, {
                warehouseIds: chosen,
                name: shared ? name.trim() : undefined,
                participantIds: people,
                comment: comment.trim() || undefined,
            });
            await Promise.all([['inventories', tenantId], ['warehouses', tenantId]].map((queryKey) => queryClient.invalidateQueries({ queryKey })));
            navigate(`/inventories/${tenantId}/${started.isShared ? 'shared/' : ''}${started.id}`);
        } catch (error) {
            toast.error(getApiError(error).detail ?? 'Failed to start');
            setSaving(false);
        }
    };

    const renderNodes = (nodes: WarehouseNode[], depth: number) => nodes.map(({ warehouse, inside }) => {
        const obstacle = obstacleOf(warehouse);
        return (
            <li key={warehouse.id}>
                <label className={`flex min-h-11 items-center gap-3 rounded-lg px-2 py-1.5 ${obstacle ? 'opacity-50' : 'cursor-pointer hover:bg-gray-50'}`} style={{ marginLeft: depth * 20 }}>
                    <input type="checkbox" checked={chosen.includes(warehouse.id)} disabled={!!obstacle} onChange={() => toggle(warehouse.id)} className="h-5 w-5 shrink-0 accent-brand-600" />
                    <WarehouseIcon className="h-5 w-5 shrink-0 text-amber-600" />
                    <span className="min-w-0 flex-1 text-sm">
                        <span className="block break-words font-medium text-gray-900">{warehouse.name}</span>
                        <span className="block text-xs text-gray-500">{obstacle ?? `${warehouse.productCount} product${warehouse.productCount === 1 ? '' : 's'}`}</span>
                    </span>
                </label>
                {inside.length > 0 && <ul>{renderNodes(inside, depth + 1)}</ul>}
            </li>
        );
    });

    return (
        <FormDialog
            title="Start inventory"
            dirty={people.length > 0 || !!comment || chosen.length !== initial.length || chosen.some((id) => !initial.includes(id))}
            canSave={chosen.length > 0 && (!shared || !!name.trim())}
            saving={saving}
            saveLabel="Start"
            footer={<span className="text-sm text-gray-500">{chosen.length} selected</span>}
            onSave={() => void start()}
            onClose={onClose}
        >
            <fieldset>
                <legend className={formLabel}>What to count</legend>
                <p className="mb-2 text-xs text-gray-500">Several warehouses are counted together and give one Excel file. Each keeps its own amounts.</p>
                <div className="divide-y divide-gray-100 rounded-xl border border-gray-200">
                    {groupByOwner(warehouses).map((group) => (
                        <div key={group.id} className="p-2">
                            <p className="flex items-center gap-2 px-2 py-1 text-sm font-semibold text-gray-900"><Building2 className="h-4 w-4 text-gray-400" />{group.name}</p>
                            <ul>{renderNodes(group.roots, 0)}</ul>
                        </div>
                    ))}
                </div>
            </fieldset>
            {shared && (
                <label className={formLabel}>
                    Name
                    <input maxLength={128} value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. December drinks" className={formInput} />
                </label>
            )}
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

import { useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { getApiError } from '../../api/client';
import { warehousesApi } from '../../api/warehouses';
import type { WarehousePlace } from '../../types/api';
import { FormDialog, formInput, formLabel } from '../ui';

/** Creates a warehouse under a department, or inside another warehouse. */
export function NewWarehouseDialog({ tenantId, places, onClose }: { tenantId: string; places: WarehousePlace[]; onClose: () => void }) {
    const queryClient = useQueryClient();
    const [name, setName] = useState('');
    const [description, setDescription] = useState('');
    const [parentId, setParentId] = useState('');
    const [saving, setSaving] = useState(false);
    const departments = places.filter((p) => !p.isWarehouse);
    const warehouses = places.filter((p) => p.isWarehouse);

    const save = async () => {
        setSaving(true);
        try {
            await warehousesApi.create(tenantId, { name: name.trim(), description: description.trim() || undefined, parentId });
            toast.success(`${name.trim()} created. Give people a role in it to let them in.`);
            await Promise.all([['warehouses', tenantId], ['warehouse-places', tenantId], ['departments', tenantId], ['department-children'], ['department-links', tenantId]]
                .map((queryKey) => queryClient.invalidateQueries({ queryKey })));
            onClose();
        } catch (error) {
            toast.error(getApiError(error).detail ?? 'Failed to create');
            setSaving(false);
        }
    };

    return (
        <FormDialog
            title="New warehouse"
            dirty={!!name || !!description || !!parentId}
            canSave={!!name.trim() && !!parentId}
            saving={saving}
            saveLabel="Create"
            onSave={() => void save()}
            onClose={onClose}
        >
            <label className={formLabel}>
                Name
                <input autoFocus maxLength={128} value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. Bar storage" className={formInput} />
            </label>
            <label className={formLabel}>
                Belongs to
                <select value={parentId} onChange={(e) => setParentId(e.target.value)} className={formInput}>
                    <option value="">Choose a department or a warehouse</option>
                    {departments.length > 0 && <optgroup label="Departments">{departments.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}</optgroup>}
                    {warehouses.length > 0 && <optgroup label="Inside another warehouse">{warehouses.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}</optgroup>}
                </select>
            </label>
            <label className={formLabel}>
                Description <span className="font-normal text-gray-400">(optional)</span>
                <input maxLength={500} value={description} onChange={(e) => setDescription(e.target.value)} placeholder="e.g. Drinks and ice cream" className={formInput} />
            </label>
        </FormDialog>
    );
}

import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { toast } from 'sonner';
import { getApiError } from '../../api/client';
import { warehousesApi } from '../../api/warehouses';
import type { Option } from '../../types/api';
import { PeoplePicker } from '../tasks/PeoplePicker';
import { FormDialog } from '../ui';

/** Change who helps with an open inventory. */
export function PeopleDialog({ tenantId, warehouseId, participants, onSave, onClose }: {
    tenantId: string;
    /** One the user runs: that is what lets them see the company's people. */
    warehouseId: string;
    participants: Option[];
    onSave: (ids: string[]) => Promise<void>;
    onClose: () => void;
}) {
    const initial = participants.map((p) => p.id);
    const [people, setPeople] = useState(initial);
    const [saving, setSaving] = useState(false);
    const { data: options = [] } = useQuery({
        queryKey: ['warehouse-people', tenantId, warehouseId],
        queryFn: () => warehousesApi.getPeople(tenantId, warehouseId),
    });
    const dirty = people.length !== initial.length || people.some((id) => !initial.includes(id));

    const save = async () => {
        setSaving(true);
        try {
            await onSave(people);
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

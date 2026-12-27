import { useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { departmentsApi } from '../../api/departments';
import { EditDialog } from '../../components/ui';
import type { Department, DepartmentType } from '../../types/api';

export function EditDepartmentDialog({ tenantId, department, types, onClose }: {
    tenantId: string;
    department: Department;
    types: DepartmentType[];
    onClose: () => void;
}) {
    const queryClient = useQueryClient();
    const [typeId, setTypeId] = useState(department.departmentTypeId);

    return (
        <EditDialog
            title="Edit department"
            name={department.name}
            description={department.description}
            extraDirty={typeId !== department.departmentTypeId}
            onClose={onClose}
            onSave={async (values) => {
                await departmentsApi.update(tenantId, department.id, { ...values, departmentTypeId: typeId });
                // The name shows up in many lists: members, tasks, the context switcher.
                await queryClient.invalidateQueries();
            }}
        >
            <label className="block text-sm font-medium text-gray-700">
                Type
                <select
                    value={typeId}
                    onChange={(e) => setTypeId(e.target.value)}
                    className="mt-1 block w-full rounded-lg border border-gray-300 px-3 py-2 text-sm font-normal shadow-sm focus:border-brand-500 focus:outline-none focus:ring-4 focus:ring-brand-100"
                >
                    {types.map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}
                </select>
            </label>
        </EditDialog>
    );
}

import { useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { rolesApi } from '../../api/security';
import { EditDialog } from '../../components/ui';
import type { Role } from '../../types/api';

export function EditRoleDialog({ tenantId, role, onClose }: { tenantId: string; role: Role; onClose: () => void }) {
    const queryClient = useQueryClient();
    const [appliesToSubtree, setAppliesToSubtree] = useState(role.appliesToSubtree);

    return (
        <EditDialog
            title="Edit role"
            name={role.name}
            description={role.description}
            extraDirty={appliesToSubtree !== role.appliesToSubtree}
            onClose={onClose}
            onSave={async (values) => {
                await rolesApi.update(tenantId, role.departmentId, role.id, { ...values, appliesToSubtree });
                await queryClient.invalidateQueries();
            }}
        >
            <label className="flex items-start gap-2 text-sm text-gray-700">
                <input
                    type="checkbox"
                    checked={appliesToSubtree}
                    onChange={(e) => setAppliesToSubtree(e.target.checked)}
                    className="mt-0.5 rounded border-gray-300"
                />
                <span>
                    <span className="font-medium">Applies to sub-departments</span>
                    <span className="block text-xs text-gray-500">Permissions reach into all departments below this one. Use for managers.</span>
                </span>
            </label>
        </EditDialog>
    );
}

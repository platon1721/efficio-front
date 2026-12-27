import { Overlay } from '../../components/ui';
import { useState } from 'react';
import { useQuery, useMutation } from '@tanstack/react-query';
import { UserPlus, X } from 'lucide-react';
import { toast } from 'sonner';
import { membersApi } from '../../api/members';
import { rolesApi } from '../../api/security';
import { departmentMembersApi } from '../../api/departmentMembers';
import { getApiError } from '../../api/client';

/**
 * Add an existing tenant member to this department with a role.
 * Both dropdowns come from data that already exists: tenant members (who
 * accepted their invite) and this department's roles. No invite here — the
 * person is already in the tenant.
 */
export function AddDepartmentMemberModal({
                                             tenantId,
                                             departmentId,
                                             existingUserIds,
                                             onClose,
                                             onAdded,
                                         }: {
    tenantId: string;
    departmentId: string;
    existingUserIds: string[];
    onClose: () => void;
    onAdded: () => void;
}) {
    const [userId, setUserId] = useState('');
    const [roleId, setRoleId] = useState('');

    // Active tenant members not already in this department.
    const { data: members } = useQuery({
        queryKey: ['members', tenantId],
        queryFn: () => membersApi.getByTenant(tenantId),
    });

    const availableMembers = (members ?? []).filter(
        (m) => m.status === 'Active' && !existingUserIds.includes(m.userId)
    );

    // Roles defined in this department.
    const { data: roles } = useQuery({
        queryKey: ['roles', departmentId],
        queryFn: () => rolesApi.getByDepartment(tenantId, departmentId),
    });

    const add = useMutation({
        mutationFn: () => departmentMembersApi.add(tenantId, departmentId, userId, roleId),
        onSuccess: () => {
            toast.success('Member added to department');
            onAdded();
        },
        onError: (error) => toast.error(getApiError(error).detail ?? 'Failed to add'),
    });

    return (
        <Overlay onDismiss={onClose}>
            <div className="w-full max-w-md rounded-lg bg-white shadow-xl">
                <div className="flex items-center justify-between border-b border-gray-100 px-5 py-4">
                    <h2 className="flex items-center gap-2 font-semibold text-gray-900">
                        <UserPlus className="h-5 w-5 text-brand-600" />
                        Add member to department
                    </h2>
                    <button onClick={onClose} className="rounded p-1 text-gray-400 hover:bg-gray-100">
                        <X className="h-4 w-4" />
                    </button>
                </div>

                <div className="space-y-4 p-5">
                    <div>
                        <label className="block text-sm font-medium text-gray-700">Company member</label>
                        <select
                            value={userId}
                            onChange={(e) => setUserId(e.target.value)}
                            className="mt-1 block w-full rounded-lg border border-gray-300 px-3 py-2 text-sm shadow-sm focus:border-brand-500 focus:outline-none focus:ring-4 focus:ring-brand-100"
                        >
                            <option value="">Select a member…</option>
                            {availableMembers.map((m) => {
                                const name = [m.firstName, m.lastName].filter(Boolean).join(' ');
                                return (
                                    <option key={m.userId} value={m.userId}>
                                        {name ? `${name} (${m.email})` : m.email}
                                    </option>
                                );
                            })}
                        </select>
                        {availableMembers.length === 0 && (
                            <p className="mt-1 text-xs text-gray-500">
                                No available members. Invite people to the company first.
                            </p>
                        )}
                    </div>

                    <div>
                        <label className="block text-sm font-medium text-gray-700">Role</label>
                        <select
                            value={roleId}
                            onChange={(e) => setRoleId(e.target.value)}
                            className="mt-1 block w-full rounded-lg border border-gray-300 px-3 py-2 text-sm shadow-sm focus:border-brand-500 focus:outline-none focus:ring-4 focus:ring-brand-100"
                        >
                            <option value="">Select a role…</option>
                            {(roles ?? []).map((r) => (
                                <option key={r.id} value={r.id} disabled={!r.canAssign}>{r.name}</option>
                            ))}
                        </select>
                        {(roles ?? []).length === 0 && (
                            <p className="mt-1 text-xs text-gray-500">
                                No roles in this department yet. Create one first.
                            </p>
                        )}
                    </div>
                </div>

                <div className="flex justify-end gap-2 border-t border-gray-100 px-5 py-4">
                    <button onClick={onClose} className="rounded-lg border border-gray-300 px-3 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50">
                        Cancel
                    </button>
                    <button
                        onClick={() => add.mutate()}
                        disabled={!userId || !roleId || add.isPending}
                        className="rounded-lg bg-brand-gradient px-3 py-2 text-sm font-medium text-white hover:brightness-110 disabled:opacity-50"
                    >
                        {add.isPending ? 'Adding…' : 'Add member'}
                    </button>
                </div>
            </div>
        </Overlay>
    );
}
import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Users, UserPlus, Trash2 } from 'lucide-react';
import { toast } from 'sonner';
import { departmentMembersApi } from '../../api/departmentMembers';
import { getApiError } from '../../api/client';
import { AddDepartmentMemberModal } from './AddDepartmentMemberModal';
import { Permissions } from '../../access/permissions';
import { usePermissions } from '../../access/usePermissions';
import { rolesApi } from '../../api/security';

/**
 * Members section for a department detail page: who holds a role here,
 * plus adding/removing. Drop into DepartmentDetailPage.
 */
export function DepartmentMembersSection({
                                             tenantId,
                                             departmentId,
                                         }: {
    tenantId: string;
    departmentId: string;
}) {
    const [showAdd, setShowAdd] = useState(false);
    const queryClient = useQueryClient();
    const { can } = usePermissions(departmentId);
    const canAssign = can(Permissions.departments.assignPeople);

    const { data: members, isLoading } = useQuery({
        queryKey: ['department-members', departmentId],
        queryFn: () => departmentMembersApi.getByDepartment(tenantId, departmentId),
    });

    const { data: roles = [] } = useQuery({
        queryKey: ['roles', departmentId],
        queryFn: () => rolesApi.getByDepartment(tenantId, departmentId),
        enabled: canAssign,
    });

    const refresh = () => {
        queryClient.invalidateQueries({ queryKey: ['department-members', departmentId] });
        queryClient.invalidateQueries({ queryKey: ['members', tenantId] });
        // It may have been the user's own role.
        queryClient.invalidateQueries({ queryKey: ['my-permissions'] });
        queryClient.invalidateQueries({ queryKey: ['my-context'] });
    };

    const changeRole = useMutation({
        mutationFn: ({ userId, roleId }: { userId: string; roleId: string }) =>
            departmentMembersApi.add(tenantId, departmentId, userId, roleId),
        onSuccess: () => { toast.success('Role changed'); refresh(); },
        onError: (error) => toast.error(getApiError(error).detail ?? 'Failed to change the role'),
    });

    const remove = useMutation({
        mutationFn: (userId: string) => departmentMembersApi.remove(tenantId, departmentId, userId),
        onSuccess: () => {
            toast.success('Member removed');
            refresh();
        },
        onError: (error) => toast.error(getApiError(error).detail ?? 'Failed to remove'),
    });

    const existingUserIds = (members ?? []).map((m) => m.userId);

    return (
        <div className="rounded-lg border border-gray-200 bg-white">
            <div className="flex items-center justify-between border-b border-gray-100 px-5 py-3.5">
                <h3 className="flex items-center gap-2 font-medium text-gray-900">
                    <Users className="h-4 w-4 text-gray-400" />
                    Members
                </h3>
                {canAssign && (
                    <button
                        onClick={() => setShowAdd(true)}
                        className="inline-flex items-center gap-1.5 rounded-lg bg-brand-gradient px-2.5 py-1.5 text-xs font-medium text-white hover:brightness-110"
                    >
                        <UserPlus className="h-3.5 w-3.5" />
                        Add member
                    </button>
                )}
            </div>

            {isLoading ? (
                <p className="px-5 py-4 text-sm text-gray-500">Loading…</p>
            ) : members && members.length > 0 ? (
                <div className="divide-y divide-gray-50">
                    {members.map((m) => {
                        const name = [m.firstName, m.lastName].filter(Boolean).join(' ');
                        return (
                            <div key={m.userId} className="flex items-center gap-3 px-5 py-3">
                                <div className="flex h-8 w-8 items-center justify-center rounded-full bg-brand-50 text-xs font-medium text-brand-700">
                                    {(name[0] ?? m.email[0] ?? '?').toUpperCase()}
                                </div>
                                <div className="flex-1">
                                    {name && <div className="text-sm font-medium text-gray-900">{name}</div>}
                                    <div className="text-sm text-gray-500">{m.email}</div>
                                </div>
                                {canAssign && !m.whyNotChange ? (
                                    <select
                                        aria-label={`Role of ${m.email}`}
                                        value={m.roleId}
                                        disabled={changeRole.isPending}
                                        onChange={(e) => changeRole.mutate({ userId: m.userId, roleId: e.target.value })}
                                        className="rounded-lg border border-gray-300 bg-white px-2 py-1.5 text-sm text-gray-700 focus:border-brand-500 focus:outline-none focus:ring-4 focus:ring-brand-100"
                                    >
                                        {!roles.some((r) => r.id === m.roleId) && <option value={m.roleId}>{m.roleName}</option>}
                                        {roles.map((r) => <option key={r.id} value={r.id} disabled={!r.canAssign}>{r.name}</option>)}
                                    </select>
                                ) : (
                                    <span title={(canAssign && m.whyNotChange) || undefined} className="rounded-md bg-gray-100 px-2 py-0.5 text-xs font-medium text-gray-700">{m.roleName}</span>
                                )}
                                {canAssign && !m.whyNotChange && (
                                    <button
                                        onClick={() => { if (confirm(`Remove ${m.email} from this department?`)) remove.mutate(m.userId); }}
                                        className="rounded p-1 text-gray-400 hover:bg-red-50 hover:text-red-600"
                                    >
                                        <Trash2 className="h-4 w-4" />
                                    </button>
                                )}
                            </div>
                        );
                    })}
                </div>
            ) : (
                <p className="px-5 py-6 text-center text-sm text-gray-400">
                    No members in this department yet.
                </p>
            )}

            {showAdd && (
                <AddDepartmentMemberModal
                    tenantId={tenantId}
                    departmentId={departmentId}
                    existingUserIds={existingUserIds}
                    onClose={() => setShowAdd(false)}
                    onAdded={() => {
                        setShowAdd(false);
                        refresh();
                    }}
                />
            )}
        </div>
    );
}
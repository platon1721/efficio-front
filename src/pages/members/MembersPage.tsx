import { useParams } from 'react-router-dom';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Users, UserPlus } from 'lucide-react';
import { useState } from 'react';
import { tenantsApi } from '../../api/tenants';
import { membersApi } from '../../api/members';
import { Breadcrumb } from '../../components/detail';
import { InviteUserModal } from './InviteUserModal';
import { Permissions } from '../../access/permissions';
import { usePermissions } from '../../access/usePermissions';
import { useAuth } from '../../auth/AuthProvider';
import { MemberActions } from './MemberActions';

export function MembersPage() {
    const { tenantId } = useParams<{ tenantId: string }>();
    const [showInvite, setShowInvite] = useState(false);
    const queryClient = useQueryClient();

    const { data: tenant } = useQuery({
        queryKey: ['tenant', tenantId],
        queryFn: () => tenantsApi.getById(tenantId!),
        enabled: !!tenantId,
    });

    const { user } = useAuth();
    const { can } = usePermissions(tenant?.rootDepartmentId);
    const canManage = can(Permissions.members.manage);

    const { data: members, isLoading } = useQuery({
        queryKey: ['members', tenantId],
        queryFn: () => membersApi.getByTenant(tenantId!),
        enabled: !!tenantId,
    });

    return (
        <div className="space-y-6">
            <Breadcrumb
                items={[
                    { label: 'Companies', to: '/tenants' },
                    { label: tenant?.name ?? '...', to: `/tenants/${tenantId}` },
                    { label: 'Members' },
                ]}
            />

            <div className="flex items-center justify-between">
                <div>
                    <h1 className="text-2xl font-bold text-gray-900">Members</h1>
                    <p className="text-sm text-gray-500">People who belong to this company and their roles</p>
                </div>
                {can(Permissions.members.invite) && (
                    <button
                        onClick={() => setShowInvite(true)}
                        className="inline-flex items-center gap-1.5 rounded-lg bg-brand-gradient px-3 py-2 text-sm font-medium text-white hover:brightness-110"
                    >
                        <UserPlus className="h-4 w-4" />
                        Invite user
                    </button>
                )}
            </div>

            {isLoading ? (
                <p className="text-sm text-gray-500">Loading...</p>
            ) : members && members.length > 0 ? (
                <div className="overflow-hidden rounded-lg border border-gray-200 bg-white">
                    <table className="min-w-full divide-y divide-gray-200">
                        <thead className="bg-gray-50">
                        <tr>
                            <th className="px-5 py-3 text-left text-xs font-medium uppercase text-gray-500">User</th>
                            <th className="px-5 py-3 text-left text-xs font-medium uppercase text-gray-500">Status</th>
                            <th className="px-5 py-3 text-left text-xs font-medium uppercase text-gray-500">Roles</th>
                            {canManage && <th className="px-5 py-3 text-right text-xs font-medium uppercase text-gray-500">Actions</th>}
                        </tr>
                        </thead>
                        <tbody className="divide-y divide-gray-100">
                        {members.map((member) => {
                            const displayName = [member.firstName, member.lastName].filter(Boolean).join(' ');
                            return (
                                <tr key={member.userId} className="hover:bg-gray-50">
                                    <td className="px-5 py-3.5">
                                        <div className="flex items-center gap-2.5">
                                            <div
                                                className="flex h-8 w-8 items-center justify-center rounded-full bg-brand-50 text-xs font-medium text-brand-700">
                                                {(displayName[0] ?? member.email[0] ?? '?').toUpperCase()}
                                            </div>
                                            <div>
                                                {displayName && (
                                                    <div
                                                        className="text-sm font-medium text-gray-900">{displayName}</div>
                                                )}
                                                <div className="text-sm text-gray-500">{member.email}</div>
                                            </div>
                                        </div>
                                    </td>
                                    <td className="px-5 py-3.5">
                      <span
                          className={`inline-flex rounded-full px-2 py-0.5 text-xs font-medium ${
                              member.status === 'Active'
                                  ? 'bg-green-50 text-green-700'
                                  : member.status === 'Suspended'
                                      ? 'bg-amber-50 text-amber-700'
                                      : 'bg-gray-100 text-gray-600'
                          }`}
                      >
                        {member.status}
                      </span>
                                    </td>
                                    <td className="px-5 py-3.5">
                                        {member.roles.length > 0 ? (
                                            <div className="flex flex-wrap gap-1.5">
                                                {member.roles.map((role, i) => (
                                                    <span
                                                        key={i}
                                                        className="inline-flex items-center gap-1 rounded-md bg-gray-100 px-2 py-0.5 text-xs text-gray-700"
                                                    >
                                                        <span className="font-medium">{role.roleName}</span>
                                                        <span className="text-gray-400">·</span>
                                                        <span className="text-gray-500">{role.departmentName}</span>
                                                    </span>
                                                ))}
                                            </div>
                                        ) : (
                                            <span className="text-sm text-gray-400">No roles</span>
                                        )}
                                    </td>
                                    {canManage && (
                                        <td className="whitespace-nowrap px-5 py-3.5 text-right">
                                            {member.userId !== user?.id && <MemberActions tenantId={tenantId!} member={member} />}
                                        </td>
                                    )}
                                </tr>
                            );
                        })}
                        </tbody>
                    </table>
                </div>
            ) : (
                <div className="rounded-lg border border-dashed border-gray-300 p-8 text-center">
                    <Users className="mx-auto h-8 w-8 text-gray-300" />
                    <p className="mt-2 text-sm text-gray-500">No members yet.</p>
                </div>
            )}

            {showInvite && (
                <InviteUserModal
                    tenantId={tenantId!}
                    onClose={() => setShowInvite(false)}
                    onInvited={() => {
                        setShowInvite(false);
                        queryClient.invalidateQueries({ queryKey: ['members', tenantId] });
                    }}
                />
            )}
        </div>
    );
}
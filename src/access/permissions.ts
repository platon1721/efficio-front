import type { MyTenant } from '../types/api';

/**
 * Permission keys the UI looks at. They mirror Permissions.cs in the backend,
 * which does the real checking; here they only decide what to show.
 */
export const Permissions = {
    members: { invite: 'members.invite', manage: 'members.manage' },
    departments: {
        create: 'departments.create',
        edit: 'departments.edit',
        delete: 'departments.delete',
        assignPeople: 'departments.assign-people',
        manageTypes: 'departments.manage-types',
    },
    roles: { manage: 'roles.manage' },
    tasks: { create: 'tasks.create', manage: 'tasks.manage' },
    feedback: { create: 'feedback.create', manage: 'feedback.manage' },
} as const;

/** True if the user has the permission in any department they work in. */
export const canAnywhere = (tenant: MyTenant | null | undefined, key: string) =>
    tenant?.workDepartments.some((d) => d.permissions.includes(key)) ?? false;

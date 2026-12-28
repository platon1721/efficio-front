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
    warehouse: { view: 'warehouse.view', writeOff: 'warehouse.write-off', manage: 'warehouse.manage' },
    products: { manage: 'products.manage' },
} as const;

/** Any of these opens a department under Company (PermissionCatalog.OpenDepartment in the backend). */
export const openDepartment: string[] = [
    Permissions.departments.create, Permissions.departments.edit, Permissions.departments.delete,
    Permissions.departments.assignPeople, Permissions.roles.manage,
];

/** Who sees the people of a department and their roles. */
export const openDepartmentMembers: string[] = [Permissions.departments.assignPeople, Permissions.roles.manage];

/** Any of these opens a warehouse (PermissionCatalog.OpenWarehouse in the backend). */
export const openWarehouse: string[] = [
    Permissions.warehouse.view, Permissions.warehouse.writeOff, Permissions.warehouse.manage,
];

/** Who sees the company's products (AccessGuard.RequireProductReaderAsync in the backend). */
export const readProducts: string[] = [Permissions.products.manage, Permissions.warehouse.manage];

/** True if the user has the permission in any department they work in. */
export const canAnywhere = (tenant: MyTenant | null | undefined, key: string) =>
    tenant?.workDepartments.some((d) => d.permissions.includes(key)) ?? false;

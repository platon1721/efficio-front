import { Building2, KeyRound, ListTodo, MessageSquare, Package, Shield, Users, Warehouse, type LucideIcon } from 'lucide-react';
import type { Permission } from '../types/api';

export interface PermissionSection {
    key: string;
    name: string;
    icon: LucideIcon;
    permissions: Permission[];
}

/** Sections in the order they are shown, by the first part of the permission key. */
const known: Omit<PermissionSection, 'permissions'>[] = [
    { key: 'tasks', name: 'Tasks', icon: ListTodo },
    { key: 'feedback', name: 'Feedback', icon: MessageSquare },
    { key: 'warehouse', name: 'Warehouse', icon: Warehouse },
    { key: 'products', name: 'Products', icon: Package },
    { key: 'members', name: 'Members', icon: Users },
    { key: 'departments', name: 'Departments', icon: Building2 },
    { key: 'roles', name: 'Roles', icon: Shield },
];

const sectionKey = (permission: Permission) => permission.key.split('.')[0];

/**
 * Splits permissions by what they are about ("tasks.create" → Tasks). A new
 * kind of permission shows up at the end under its own key until it is named above.
 */
function groupPermissions(permissions: Permission[]): PermissionSection[] {
    const unknown = [...new Set(permissions.map(sectionKey))]
        .filter((key) => !known.some((s) => s.key === key))
        .sort()
        .map((key) => ({ key, name: key.charAt(0).toUpperCase() + key.slice(1), icon: KeyRound }));

    return [...known, ...unknown]
        .map((section) => ({
            ...section,
            permissions: permissions
                .filter((p) => sectionKey(p) === section.key)
                .sort((a, b) => a.key.localeCompare(b.key)),
        }))
        .filter((section) => section.permissions.length > 0);
}

export interface PermissionArea {
    title: string;
    description: string;
    administrative: boolean;
    sections: PermissionSection[];
}

/** Work permissions, handed out by whoever manages roles, and administration, which comes from the top of the company. */
export function splitPermissions(permissions: Permission[]): PermissionArea[] {
    return [
        {
            title: 'Work',
            description: 'Anyone who manages roles can give these in their department.',
            administrative: false,
            sections: groupPermissions(permissions.filter((p) => !p.isAdministrative)),
        },
        {
            title: 'Administration',
            description: 'Given by the owner, or in sub-departments by someone who manages roles from the top department.',
            administrative: true,
            sections: groupPermissions(permissions.filter((p) => p.isAdministrative)),
        },
    ].filter((area) => area.sections.length > 0);
}

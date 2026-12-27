import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';
import { useQuery } from '@tanstack/react-query';
import { myApi } from '../api/my';
import { useAuth } from '../auth/AuthProvider';
import type { MyContext, MyTenant, MyWorkDepartment } from '../types/api';

/**
 * The active working context:
 *  - 'all'        → global overview across every tenant/department (view only)
 *  - 'department' → a specific department; actions are enabled per its permissions
 */
export type ActiveContext =
    | { type: 'all' }
    | { type: 'department'; tenantId: string; departmentId: string };

interface AccessContextValue {
    context: MyContext | null;
    isLoading: boolean;

    isPlatformAdmin: boolean;
    isGodAdmin: boolean;

    /** The active context: all-contexts overview, or one department. */
    activeContext: ActiveContext;
    /** True when in the global overview (view-only, no per-department actions). */
    isAllContexts: boolean;

    /** False when the user works in one department, which is then always active. */
    canSwitchContext: boolean;

    /** Switch to the global overview. */
    selectAllContexts: () => void;
    /** Switch to a specific department (enables actions there). */
    selectDepartment: (tenantId: string, departmentId: string) => void;

    /** The tenant of the active department, or null in all-contexts mode. */
    activeTenant: MyTenant | null;
    /** The active department object, or null in all-contexts mode. */
    activeDepartment: MyWorkDepartment | null;

    /**
     * Permissions in the active department. Empty in all-contexts mode —
     * the overview is view-only, so no action permissions apply.
     */
    permissions: string[];
    hasPermission: (key: string) => boolean;
    permissionsLoading: boolean;
}

const AccessContext = createContext<AccessContextValue | undefined>(undefined);

const CONTEXT_KEY = 'efficio.activeContext';

function loadStoredContext(): ActiveContext {
    try {
        const raw = localStorage.getItem(CONTEXT_KEY);
        if (raw) {
            const parsed = JSON.parse(raw) as ActiveContext;
            if (parsed.type === 'all' || parsed.type === 'department') return parsed;
        }
    } catch {
        // ignore malformed storage
    }
    return { type: 'all' };
}

function findOnlyDepartment(context: MyContext | undefined): ActiveContext | null {
    const all = (context?.tenants ?? []).flatMap((t) => t.workDepartments.map((d) => ({ tenantId: t.tenantId, departmentId: d.departmentId })));
    return all.length === 1 ? { type: 'department', ...all[0] } : null;
}

export function AccessProvider({ children }: { children: ReactNode }) {
    const { user } = useAuth();

    const { data: context, isLoading } = useQuery({
        // Key by user id so one user's context never leaks to the next after
        // a logout/login in the same session.
        queryKey: ['my-context', user?.id],
        queryFn: myApi.getContext,
        staleTime: 5 * 60 * 1000,
        enabled: !!localStorage.getItem('efficio_token') && !!user,
        retry: false,
    });

    const [chosenContext, setChosenContext] = useState<ActiveContext>(loadStoredContext);

    // With one department there is nothing to choose: it is always the active one.
    const onlyDepartment = findOnlyDepartment(context);
    const activeContext = onlyDepartment ?? chosenContext;

    const persist = (ctx: ActiveContext) => {
        setChosenContext(ctx);
        localStorage.setItem(CONTEXT_KEY, JSON.stringify(ctx));
    };

    const selectAllContexts = () => persist({ type: 'all' });
    const selectDepartment = (tenantId: string, departmentId: string) =>
        persist({ type: 'department', tenantId, departmentId });

    // If the stored department no longer exists (roles changed), fall back to 'all'.
    useEffect(() => {
        if (!context) return;
        if (activeContext.type !== 'department') return;

        const tenant = context.tenants.find((t) => t.tenantId === activeContext.tenantId);
        const deptExists = tenant?.workDepartments.some(
            (d) => d.departmentId === activeContext.departmentId
        );
        if (!deptExists) persist({ type: 'all' });
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [context]);

    const activeTenant =
        activeContext.type === 'department'
            ? context?.tenants.find((t) => t.tenantId === activeContext.tenantId) ?? null
            : null;

    const activeDepartment =
        activeContext.type === 'department'
            ? activeTenant?.workDepartments.find(
            (d) => d.departmentId === activeContext.departmentId
        ) ?? null
            : null;

    // Permissions only make sense for a specific department. In all-contexts
    // mode we don't fetch — the overview is view-only.
    const departmentId =
        activeContext.type === 'department' ? activeContext.departmentId : null;

    const { data: permData, isLoading: permissionsLoading } = useQuery({
        queryKey: ['my-permissions', user?.id, departmentId],
        queryFn: () => myApi.getPermissions(departmentId!),
        enabled: !!departmentId,
        staleTime: 5 * 60 * 1000,
    });

    const permissions = departmentId ? permData?.permissions ?? [] : [];
    const hasPermission = (key: string) => permissions.includes(key);

    const value: AccessContextValue = {
        context: context ?? null,
        isLoading,
        isPlatformAdmin: (context?.user.isPlatformAdmin || context?.user.isGodAdmin) ?? false,
        isGodAdmin: context?.user.isGodAdmin ?? false,
        activeContext,
        isAllContexts: activeContext.type === 'all',
        canSwitchContext: !onlyDepartment,
        selectAllContexts,
        selectDepartment,
        activeTenant,
        activeDepartment,
        permissions,
        hasPermission,
        permissionsLoading,
    };

    return <AccessContext.Provider value={value}>{children}</AccessContext.Provider>;
}

export function useAccess() {
    const ctx = useContext(AccessContext);
    if (ctx === undefined) {
        throw new Error('useAccess must be used within an AccessProvider');
    }
    return ctx;
}
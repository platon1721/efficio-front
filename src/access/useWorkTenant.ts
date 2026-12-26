import { useAccess } from './AccessProvider';
import { hasModule } from './modules';

/**
 * The company a page works in: the one picked in the context switcher, or in
 * "All contexts" the first one the user works in. A page of a module passes its
 * code, to prefer a company that has it.
 */
export function useWorkTenant(moduleCode?: string) {
    const { activeTenant, context } = useAccess();
    if (activeTenant) return activeTenant;
    const working = (context?.tenants ?? []).filter((t) => t.workDepartments.length > 0);
    return working.find((t) => moduleCode && hasModule(t, moduleCode)) ?? working[0] ?? null;
}

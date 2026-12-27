import { useState, useRef, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Globe, ChevronDown, ChevronRight, Check, Search, Settings, Building2 } from 'lucide-react';
import { useAccess } from '../../access/AccessProvider';
import { managedCompanies } from '../../access/companyAccess';

/**
 * Global context selector for the header. Default is "All contexts" (a
 * read-only overview across everything). Picking a department switches into
 * that context, where actions are enabled by the user's permissions.
 * Available on every page via the header.
 */
export function ContextSelector() {
    const {
        context,
        isAllContexts,
        canSwitchContext,
        activeTenant,
        activeDepartment,
        selectAllContexts,
        selectDepartment,
    } = useAccess();

    const [open, setOpen] = useState(false);
    const [search, setSearch] = useState('');
    const [expandedTenant, setExpandedTenant] = useState<string | null>(null);
    const ref = useRef<HTMLDivElement>(null);
    const navigate = useNavigate();

    useEffect(() => {
        function onClick(e: MouseEvent) {
            if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
        }
        if (open) document.addEventListener('mousedown', onClick);
        return () => document.removeEventListener('mousedown', onClick);
    }, [open]);

    const workTenants = (context?.tenants ?? []).filter(
        (t) => t.workDepartments.length > 0
    );

    const q = search.trim().toLowerCase();
    const filteredTenants = q
        ? workTenants
            .map((t) => ({
                ...t,
                workDepartments: t.workDepartments.filter(
                    (d) =>
                        d.name.toLowerCase().includes(q) ||
                        t.name.toLowerCase().includes(q) ||
                        d.roleName.toLowerCase().includes(q)
                ),
            }))
            .filter((t) => t.workDepartments.length > 0)
        : workTenants;

    // Nothing to work in — no selector (admin-only user).
    if (workTenants.length === 0) return null;

    const triggerLabel = isAllContexts ? 'All contexts' : activeDepartment?.name ?? 'Select';
    const triggerSub =
        !isAllContexts && activeTenant
            ? `${activeTenant.name}${activeDepartment ? ` · ${activeDepartment.roleName}` : ''}`
            : undefined;

    const label = (
        <>
            {isAllContexts ? (
                <Globe className="h-4 w-4 text-gray-500" />
            ) : (
                <Building2 className="h-4 w-4 text-brand-600" />
            )}
            <span className="flex flex-col items-start leading-tight">
          <span className="text-sm font-medium text-gray-900">{triggerLabel}</span>
                {triggerSub && <span className="text-[11px] text-gray-500">{triggerSub}</span>}
        </span>
        </>
    );

    // One department: shown, but there is nothing to switch to.
    if (!canSwitchContext) return <div className="flex items-center gap-2 px-1 py-2">{label}</div>;

    return (
        <div className="relative" ref={ref}>
            <button
                onClick={() => setOpen((o) => !o)}
                className="flex items-center gap-2 rounded-lg border border-gray-200 bg-white px-3 py-2 hover:border-gray-300"
            >
                {label}
                <ChevronDown className="h-4 w-4 text-gray-400" />
            </button>

            {open && (
                <div className="absolute left-0 z-50 mt-1.5 w-80 overflow-hidden rounded-lg border border-gray-200 bg-white shadow-lg">
                    {/* Search */}
                    <div className="border-b border-gray-100 p-2">
                        <div className="flex items-center gap-2 rounded-md bg-gray-50 px-2.5 py-1.5">
                            <Search className="h-4 w-4 text-gray-400" />
                            <input
                                autoFocus
                                value={search}
                                onChange={(e) => setSearch(e.target.value)}
                                placeholder="Search contexts"
                                className="w-full bg-transparent text-sm outline-none placeholder:text-gray-400"
                            />
                        </div>
                    </div>

                    <div className="max-h-96 overflow-y-auto">
                        {/* All contexts */}
                        <button
                            onClick={() => { selectAllContexts(); setOpen(false); }}
                            className={`flex w-full items-center gap-2.5 px-3 py-2.5 text-left hover:bg-gray-50 ${
                                isAllContexts ? 'bg-brand-50/60' : ''
                            }`}
                        >
                            <div className="flex h-8 w-8 items-center justify-center rounded-md bg-gray-100">
                                <Globe className="h-4 w-4 text-gray-600" />
                            </div>
                            <div className="flex-1">
                                <div className="text-sm font-medium text-gray-900">All contexts</div>
                                <div className="text-xs text-gray-500">Overview across everything</div>
                            </div>
                            {isAllContexts && <Check className="h-4 w-4 text-brand-600" />}
                        </button>

                        {/* Tenants → departments */}
                        <p className="px-3 pt-2 pb-1 text-[11px] font-semibold uppercase tracking-wide text-gray-400">
                            Companies
                        </p>
                        {filteredTenants.map((tenant) => {
                            const expanded = q ? true : expandedTenant === tenant.tenantId;
                            return (
                                <div key={tenant.tenantId}>
                                    <button
                                        onClick={() =>
                                            setExpandedTenant(expanded ? null : tenant.tenantId)
                                        }
                                        className="flex w-full items-center gap-2.5 px-3 py-2 text-left hover:bg-gray-50"
                                    >
                                        <div className="flex h-8 w-8 items-center justify-center rounded-md bg-brand-50">
                                            <Building2 className="h-4 w-4 text-brand-600" />
                                        </div>
                                        <div className="flex-1">
                                            <div className="text-sm font-medium text-gray-900">{tenant.name}</div>
                                            <div className="text-xs text-gray-500">
                                                {tenant.workDepartments.length} department
                                                {tenant.workDepartments.length === 1 ? '' : 's'}
                                            </div>
                                        </div>
                                        {expanded ? (
                                            <ChevronDown className="h-4 w-4 text-gray-400" />
                                        ) : (
                                            <ChevronRight className="h-4 w-4 text-gray-400" />
                                        )}
                                    </button>

                                    {expanded && (
                                        <div className="ml-5 border-l border-gray-100">
                                            {tenant.workDepartments.map((dept) => {
                                                const isActive =
                                                    !isAllContexts &&
                                                    activeDepartment?.departmentId === dept.departmentId;
                                                return (
                                                    <button
                                                        key={dept.departmentId}
                                                        onClick={() => {
                                                            selectDepartment(tenant.tenantId, dept.departmentId);
                                                            setOpen(false);
                                                        }}
                                                        className={`flex w-full items-center gap-2.5 py-2 pl-4 pr-3 text-left hover:bg-gray-50 ${
                                                            isActive ? 'bg-brand-50/60' : ''
                                                        }`}
                                                    >
                                                        <div className="flex-1">
                                                            <div className="text-sm font-medium text-gray-900">{dept.name}</div>
                                                            <div className="text-xs text-gray-500">{dept.roleName}</div>
                                                        </div>
                                                        {isActive && <Check className="h-4 w-4 text-brand-600" />}
                                                    </button>
                                                );
                                            })}
                                        </div>
                                    )}
                                </div>
                            );
                        })}
                    </div>

                    {/* Manage */}
                    {managedCompanies(context?.tenants).length > 0 && (
                        <button
                            onClick={() => { setOpen(false); navigate('/tenants'); }}
                            className="flex w-full items-center gap-2 border-t border-gray-100 px-3 py-2.5 text-sm text-gray-600 hover:bg-gray-50"
                        >
                            <Settings className="h-4 w-4" />
                            Manage companies
                        </button>
                    )}
                </div>
            )}
        </div>
    );
}
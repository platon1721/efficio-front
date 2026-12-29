import { useState } from 'react';
import { Link, useParams, useNavigate } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { Boxes, Building2, ChevronDown, ChevronRight, Warehouse } from 'lucide-react';
import { tenantsApi } from '../../api/tenants';
import { departmentsApi, departmentLinksApi } from '../../api/departments';
import { useCompanyAccess } from '../../access/useCompanyAccess';
import { Breadcrumb } from '../../components/detail';
import { EmptyState, SearchInput, Toolbar } from '../../components/ui';
import { buildTree, filterTree, toRows, type DepartmentRow } from './departmentTree';

const plural = (n: number, word: string) => `${n} ${word}${n === 1 ? '' : 's'}`;

export function DepartmentsPage() {
    const { tenantId } = useParams<{ tenantId: string }>();
    const navigate = useNavigate();
    const [search, setSearch] = useState('');
    const [showWarehouses, setShowWarehouses] = useState(true);
    const [closed, setClosed] = useState<ReadonlySet<string>>(new Set());
    const { access } = useCompanyAccess(tenantId);

    const { data: tenant } = useQuery({
        queryKey: ['tenant', tenantId],
        queryFn: () => tenantsApi.getById(tenantId!),
        enabled: !!tenantId,
    });

    const { data: departments = [], isLoading: loadingDepartments, isError: departmentsFailed } = useQuery({
        queryKey: ['departments', tenantId],
        queryFn: () => departmentsApi.getAll(tenantId!),
        enabled: !!tenantId,
    });

    const { data: links = [], isLoading: loadingLinks, isError: linksFailed } = useQuery({
        queryKey: ['department-links', tenantId],
        queryFn: () => departmentLinksApi.getAll(tenantId!),
        enabled: !!tenantId,
    });

    const isLoading = loadingDepartments || loadingLinks;
    const isError = departmentsFailed || linksFailed;
    const realCount = departments.filter((d) => !d.isWarehouse).length;
    const warehouseCount = departments.length - realCount;
    // Someone who runs only warehouses has nothing else to see here.
    const roots = buildTree(departments, links, showWarehouses || realCount === 0);
    const q = search.trim().toLowerCase();
    const shown = q
        ? filterTree(roots, (d) => [d.name, d.description, d.departmentTypeName].some((text) => text?.toLowerCase().includes(q)))
        : roots;
    const rows = toRows(shown, (id) => !q && closed.has(id));
    const toggle = (id: string) => setClosed((now) => {
        const next = new Set(now);
        if (!next.delete(id)) next.add(id);
        return next;
    });

    return (
        <div className="space-y-6">
            <Breadcrumb
                items={[
                    { label: 'Companies', to: '/tenants' },
                    { label: tenant?.name ?? '...', to: `/tenants/${tenantId}` },
                    { label: 'Departments' },
                ]}
            />

            <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                    <h1 className="text-2xl font-bold text-gray-900">Departments</h1>
                    <p className="text-sm text-gray-500">The departments you manage in this company</p>
                </div>
                {access?.departmentTypes && (
                    <button
                        onClick={() => navigate(`/tenants/${tenantId}/department-types`)}
                        className="inline-flex items-center gap-1.5 rounded-lg border border-gray-300 px-3 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50"
                    >
                        <Boxes className="h-4 w-4" />
                        Manage types
                    </button>
                )}
            </div>

            {isLoading ? (
                <p className="text-sm text-gray-500">Loading...</p>
            ) : isError ? (
                <EmptyState icon={Building2} text="Couldn't load the departments. Try again in a moment." />
            ) : departments.length === 0 ? (
                <EmptyState icon={Building2} text="No departments yet. The root department is created automatically when the company is set up." />
            ) : (
                <>
                    {departments.length > 1 && (
                        <Toolbar>
                            <SearchInput value={search} onChange={setSearch} placeholder="Search departments" />
                            {realCount > 0 && warehouseCount > 0 && (
                                <label className="flex h-11 cursor-pointer items-center gap-2 rounded-xl border border-gray-200 bg-white px-3.5 text-sm text-gray-600 hover:bg-gray-50">
                                    <input type="checkbox" checked={showWarehouses} onChange={(e) => setShowWarehouses(e.target.checked)} className="h-4 w-4 accent-amber-600" />
                                    Show warehouses
                                </label>
                            )}
                        </Toolbar>
                    )}
                    {rows.length > 0 ? (
                        <div className="overflow-hidden rounded-xl border border-gray-200 bg-white">
                            <table className="w-full table-fixed">
                                <thead className="border-b border-gray-200 bg-gray-50 text-left text-xs font-medium uppercase text-gray-500">
                                    <tr>
                                        <th className="px-5 py-3 font-medium">Name</th>
                                        <th className="hidden w-44 px-3 py-3 font-medium lg:table-cell">Type</th>
                                        <th className="hidden w-[24%] px-3 py-3 font-medium xl:table-cell">Description</th>
                                        <th className="w-20 px-3 py-3 font-medium lg:w-44"><span className="max-lg:sr-only">Warehouses</span></th>
                                        <th className="w-12"><span className="sr-only">Open</span></th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-gray-100">
                                    {rows.map((row) => (
                                        <Row
                                            key={row.node.department.id}
                                            row={row}
                                            to={`/tenants/${tenantId}/departments/${row.node.department.id}`}
                                            open={!!q || !closed.has(row.node.department.id)}
                                            onToggle={q ? undefined : () => toggle(row.node.department.id)}
                                        />
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    ) : (
                        <EmptyState icon={Building2} text="No departments match." actionLabel="Clear search" onAction={() => setSearch('')} />
                    )}
                    <p className="text-sm text-gray-500">
                        {[realCount > 0 && plural(realCount, 'department'), warehouseCount > 0 && plural(warehouseCount, 'warehouse')].filter(Boolean).join(' · ')}
                    </p>
                </>
            )}
        </div>
    );
}

function Row({ row: { node, lines }, to, open, onToggle }: { row: DepartmentRow; to: string; open: boolean; onToggle?: () => void }) {
    const navigate = useNavigate();
    const { department, children, warehouses } = node;
    const Icon = department.isWarehouse ? Warehouse : Building2;

    return (
        <tr onClick={() => navigate(to)} className="cursor-pointer hover:bg-gray-50">
            <td className="py-0 pl-3 pr-2 sm:pl-5">
                <div className="flex h-16 items-center">
                    {lines.map((goesOn, i) => (
                        <span key={i} aria-hidden className="relative h-full w-6 shrink-0 sm:w-9">
                            {(goesOn || i === lines.length - 1) && (
                                <span className={`absolute left-2.5 top-0 w-px bg-gray-300 sm:left-4 ${goesOn ? 'h-full' : 'h-6'}`} />
                            )}
                            {i === lines.length - 1 && (
                                <span className="absolute left-2.5 top-6 h-2 w-3 rounded-bl-lg border-b border-l border-gray-300 sm:left-4 sm:w-4" />
                            )}
                        </span>
                    ))}
                    <span className={`mr-3 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${department.isWarehouse ? 'bg-amber-50 text-amber-600' : 'bg-brand-50 text-brand-600'}`}>
                        <Icon className="h-5 w-5" />
                    </span>
                    <Link to={to} onClick={(e) => e.stopPropagation()} title={department.name} className="line-clamp-2 min-w-0 break-words text-sm font-semibold text-gray-900 hover:text-brand-700">
                        {department.name}
                    </Link>
                    {children.length > 0 && onToggle && (
                        <button
                            type="button"
                            aria-label={`${open ? 'Hide' : 'Show'} what is in ${department.name}`}
                            aria-expanded={open}
                            onClick={(e) => { e.stopPropagation(); onToggle(); }}
                            className="ml-1 shrink-0 rounded-lg p-1.5 text-gray-400 hover:bg-gray-100 hover:text-gray-700"
                        >
                            <ChevronDown className={`h-4 w-4 transition ${open ? '' : '-rotate-90'}`} />
                        </button>
                    )}
                </div>
            </td>
            <td className="hidden px-3 lg:table-cell">
                <span className={`inline-block max-w-full truncate rounded-full px-2.5 py-0.5 align-middle text-xs font-medium ${department.isWarehouse ? 'bg-amber-50 text-amber-700' : 'bg-purple-50 text-purple-700'}`}>
                    {department.departmentTypeName ?? '—'}
                </span>
            </td>
            <td className="hidden truncate px-3 text-sm text-gray-500 xl:table-cell" title={department.description ?? undefined}>{department.description || '—'}</td>
            <td className="px-3 text-sm text-gray-500">
                {warehouses > 0 ? (
                    <Link
                        to={`${to}#warehouses`}
                        onClick={(e) => e.stopPropagation()}
                        aria-label={`${plural(warehouses, 'warehouse')} of ${department.name}`}
                        className="inline-flex items-center gap-2 whitespace-nowrap hover:text-brand-700"
                    >
                        <Warehouse className="h-5 w-5 shrink-0 text-amber-600" />
                        <span className="underline underline-offset-2">{warehouses}<span className="max-lg:hidden"> warehouse{warehouses === 1 ? '' : 's'}</span></span>
                    </Link>
                ) : <span className="max-lg:hidden">—</span>}
            </td>
            <td className="pr-4"><ChevronRight className="ml-auto h-4 w-4 text-gray-400" /></td>
        </tr>
    );
}

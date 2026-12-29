import { useEffect, useState, type ReactNode } from 'react';
import { useLocation, useNavigate, useParams } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useForm } from 'react-hook-form';
import { toast } from 'sonner';
import { Network, Shield, Users, Trash2, Plus, Pencil, Warehouse as WarehouseIcon } from 'lucide-react';
import { tenantsApi } from '../../api/tenants';
import { departmentsApi, departmentTypesApi, departmentLinksApi } from '../../api/departments';
import { getApiError } from '../../api/client';
import { Breadcrumb, DetailHeader, StatCard, SectionCard } from '../../components/detail';
import type { CreateDepartmentRequest, DepartmentLink, DepartmentType } from '../../types/api';
import { Permissions, openDepartmentMembers } from '../../access/permissions';
import { usePermissions } from '../../access/usePermissions';
import { Modules } from '../../access/modules';
import { EditDepartmentDialog } from './EditDepartmentDialog';
import { countWarehouses, pathTo } from './departmentTree';

export function DepartmentDetailPage() {
    const { tenantId, departmentId } = useParams<{ tenantId: string; departmentId: string }>();
    const navigate = useNavigate();
    const queryClient = useQueryClient();
    const { hash } = useLocation();
    const [editing, setEditing] = useState(false);
    const { can } = usePermissions(departmentId);

    const { data: tenant } = useQuery({
        queryKey: ['tenant', tenantId],
        queryFn: () => tenantsApi.getById(tenantId!),
        enabled: !!tenantId,
    });

    const { data: department, isLoading } = useQuery({
        queryKey: ['department', departmentId],
        queryFn: () => departmentsApi.getById(tenantId!, departmentId!),
        enabled: !!tenantId && !!departmentId,
    });

    const { data: children } = useQuery({
        queryKey: ['department-children', departmentId],
        queryFn: () => departmentLinksApi.getChildren(tenantId!, departmentId!),
        enabled: !!tenantId && !!departmentId,
    });

    // Where it is in the company, for the path at the top.
    const { data: departments = [] } = useQuery({
        queryKey: ['departments', tenantId],
        queryFn: () => departmentsApi.getAll(tenantId!),
        enabled: !!tenantId,
    });
    const { data: links = [] } = useQuery({
        queryKey: ['department-links', tenantId],
        queryFn: () => departmentLinksApi.getAll(tenantId!),
        enabled: !!tenantId,
    });
    const path = pathTo(departmentId!, departments, links);
    const parent = path.at(-1);
    const inside = countWarehouses(departments, links);

    const { data: types } = useQuery({
        queryKey: ['department-types', tenantId],
        queryFn: () => departmentTypesApi.getAll(tenantId!),
        enabled: !!tenantId && (can(Permissions.departments.create) || can(Permissions.departments.edit)),
    });

    const deleteMutation = useMutation({
        mutationFn: () => departmentsApi.delete(tenantId!, departmentId!),
        onSuccess: () => {
            toast.success('Department deleted');
            for (const key of ['departments', 'department-links', 'warehouses', 'warehouse-places']) queryClient.invalidateQueries({ queryKey: [key, tenantId] });
            queryClient.invalidateQueries({ queryKey: ['department-children'] });
            navigate(`/tenants/${tenantId}/departments${parent ? `/${parent.id}` : ''}`);
        },
        onError: (error) => toast.error(getApiError(error).detail ?? 'Failed to delete'),
    });

    // The list links straight to the warehouses of a department.
    const ready = !!department && !!children;
    useEffect(() => {
        if (ready && hash) document.getElementById(hash.slice(1))?.scrollIntoView();
    }, [ready, hash]);

    if (isLoading) return <p className="text-sm text-gray-500">Loading...</p>;
    if (!department) return <p className="text-sm text-gray-500">Department not found.</p>;

    const byName = (a: DepartmentLink, b: DepartmentLink) => (a.childDepartmentName ?? '').localeCompare(b.childDepartmentName ?? '');
    const subDepartments = (children ?? []).filter((c) => !c.childIsWarehouse).sort(byName);
    const warehouses = (children ?? []).filter((c) => c.childIsWarehouse).sort(byName);
    const canAddWarehouses = can(Permissions.departments.create) && !!tenant?.modules.includes(Modules.warehouse);
    const showDepartments = !department.isWarehouse || subDepartments.length > 0;
    const showWarehouses = warehouses.length > 0 || canAddWarehouses;
    // Without the Warehouse module no new warehouses; an existing one keeps its type.
    const offeredTypes = types?.filter((t) => t.kind === 'Standard' || t.id === department.departmentTypeId
        || tenant?.modules.includes(Modules.warehouse));

    return (
        <div className="space-y-7">
            <Breadcrumb
                items={[
                    { label: 'Companies', to: '/tenants' },
                    { label: tenant?.name ?? '...', to: `/tenants/${tenantId}` },
                    { label: 'Departments', to: `/tenants/${tenantId}/departments` },
                    ...path.map((p) => ({ label: p.name, to: `/tenants/${tenantId}/departments/${p.id}` })),
                    { label: department.name },
                ]}
            />

            <DetailHeader
                initials={department.name.slice(0, 2).toUpperCase()}
                title={department.name}
                subtitle={department.departmentTypeName ?? undefined}
                actions={
                    <>
                        {can(Permissions.departments.edit) && (
                            <button
                                onClick={() => setEditing(true)}
                                className="inline-flex items-center gap-1.5 rounded-md border border-gray-300 px-3 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50"
                            >
                                <Pencil className="h-4 w-4" />
                                Edit
                            </button>
                        )}
                        {can(Permissions.departments.delete) && tenant && department.id !== tenant.rootDepartmentId && (
                            <button
                                onClick={() => {
                                    if (confirm(`Delete department "${department.name}"? People lose the roles they have in it.`)) deleteMutation.mutate();
                                }}
                                className="inline-flex items-center gap-1.5 rounded-md border border-red-200 px-3 py-2 text-sm font-medium text-red-600 hover:bg-red-50"
                            >
                                <Trash2 className="h-4 w-4" />
                                Delete
                            </button>
                        )}
                    </>
                }
            />

            {editing && offeredTypes && (
                <EditDepartmentDialog tenantId={tenantId!} department={department} types={offeredTypes} onClose={() => setEditing(false)} />
            )}

            {department.description && (
                <p className="text-sm text-gray-600">{department.description}</p>
            )}

            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
                {showDepartments && <StatCard label="Sub-departments" value={subDepartments.length} />}
                {showWarehouses && <StatCard label={department.isWarehouse ? 'Warehouses inside' : 'Warehouses'} value={Math.max(warehouses.length, inside.get(department.id) ?? 0)} />}
                <StatCard label="Type" value={department.departmentTypeName ?? '—'} />
            </div>

            {showDepartments && (
                <ChildrenSection
                    id="sub-departments"
                    title="Sub-departments"
                    noun="sub-department"
                    icon={<Network className="h-5 w-5 text-brand-600" />}
                    links={subDepartments}
                    inside={inside}
                    tenantId={tenantId!}
                    parentDepartmentId={departmentId!}
                    canAdd={can(Permissions.departments.create)}
                    types={types?.filter((t) => t.kind === 'Standard')}
                />
            )}
            {showWarehouses && (
                <ChildrenSection
                    id="warehouses"
                    title={department.isWarehouse ? 'Warehouses inside' : 'Warehouses'}
                    noun="warehouse"
                    icon={<WarehouseIcon className="h-5 w-5 text-amber-600" />}
                    links={warehouses}
                    inside={inside}
                    tenantId={tenantId!}
                    parentDepartmentId={departmentId!}
                    canAdd={canAddWarehouses}
                    types={types?.filter((t) => t.kind === 'Warehouse')}
                />
            )}

            {/* Other management sections */}
            <div className="grid gap-3 sm:grid-cols-2">
                {can(Permissions.roles.manage) && (
                    <SectionCard
                        to={`/tenants/${tenantId}/departments/${departmentId}/roles`}
                        icon={<Shield className="h-5 w-5 text-brand-600" />}
                        title="Roles"
                        description="Define roles and assign permissions for this department."
                    />
                )}
                {openDepartmentMembers.some(can) && (
                    <SectionCard
                        to={`/tenants/${tenantId}/departments/${departmentId}/members`}
                        icon={<Users className="h-5 w-5 text-brand-600" />}
                        title="Members"
                        description="Assign users to roles within this department."
                    />
                )}
            </div>
        </div>
    );
}

function describe(link: DepartmentLink, warehouses: number) {
    if (!link.canOpenChild) return 'Managed by someone else.';
    const text = 'People, roles and settings';
    return warehouses > 0 ? `${text} · ${warehouses} ${link.childIsWarehouse ? 'more inside' : `warehouse${warehouses === 1 ? '' : 's'}`}` : text;
}

/** One kind of what is inside the department, with a form to add more. */
function ChildrenSection({ id, title, noun, icon, links, inside, tenantId, parentDepartmentId, canAdd, types }: {
    id: string;
    title: string;
    noun: string;
    icon: ReactNode;
    links: DepartmentLink[];
    /** How many warehouses each has in it. */
    inside: Map<string, number>;
    tenantId: string;
    parentDepartmentId: string;
    canAdd: boolean;
    types?: DepartmentType[];
}) {
    const queryClient = useQueryClient();
    const [adding, setAdding] = useState(false);

    return (
        <section id={id} className="scroll-mt-20 space-y-3">
            <div className="flex items-center justify-between gap-3">
                <h2 className="text-lg font-medium text-gray-900">{title}</h2>
                {canAdd && (
                    <button
                        onClick={() => setAdding(true)}
                        className="inline-flex items-center gap-1.5 rounded-lg bg-brand-gradient px-3 py-2 text-sm font-medium text-white hover:brightness-110"
                    >
                        <Plus className="h-4 w-4" />
                        Add {noun}
                    </button>
                )}
            </div>

            {adding && types && (
                <CreateSubDepartmentForm
                    noun={noun}
                    tenantId={tenantId}
                    parentDepartmentId={parentDepartmentId}
                    types={types}
                    onClose={() => setAdding(false)}
                    onSuccess={() => {
                        setAdding(false);
                        for (const queryKey of [['department-children', parentDepartmentId], ['departments', tenantId], ['department-links', tenantId], ['warehouses', tenantId], ['warehouse-places', tenantId]])
                            queryClient.invalidateQueries({ queryKey });
                    }}
                />
            )}

            {links.length > 0 ? (
                <div className="grid gap-3 sm:grid-cols-2">
                    {links.map((link) => (
                        <SectionCard
                            key={link.id}
                            to={link.canOpenChild ? `/tenants/${tenantId}/departments/${link.childDepartmentId}` : undefined}
                            icon={icon}
                            title={link.childDepartmentName ?? 'Department'}
                            description={describe(link, inside.get(link.childDepartmentId) ?? 0)}
                        />
                    ))}
                </div>
            ) : (
                <p className="text-sm text-gray-500">No {noun}s yet.</p>
            )}
        </section>
    );
}

function CreateSubDepartmentForm({
                                     noun,
                                     tenantId,
                                     parentDepartmentId,
                                     types,
                                     onClose,
                                     onSuccess,
                                 }: {
    noun: string;
    tenantId: string;
    parentDepartmentId: string;
    types: { id: string; name: string }[];
    onClose: () => void;
    onSuccess: () => void;
}) {
    const { register, handleSubmit, formState: { errors, isSubmitting } } =
        useForm<Omit<CreateDepartmentRequest, 'parentDepartmentId'>>({
            defaultValues: { departmentTypeId: types.length === 1 ? types[0].id : '' },
        });

    const onSubmit = async (data: Omit<CreateDepartmentRequest, 'parentDepartmentId'>) => {
        try {
            await departmentsApi.create(tenantId, { ...data, parentDepartmentId });
            toast.success(`"${data.name}" created`);
            onSuccess();
        } catch (error) {
            toast.error(getApiError(error).detail ?? 'Failed to create');
        }
    };

    return (
        <div className="rounded-lg border border-gray-200 bg-white p-5">
            <h3 className="mb-4 font-medium text-gray-900">New {noun}</h3>
            <form onSubmit={handleSubmit(onSubmit)} className="space-y-3">
                <div className="grid gap-3 sm:grid-cols-2">
                    <div>
                        <label className="block text-sm font-medium text-gray-700">Name</label>
                        <input
                            className="mt-1 block w-full rounded-lg border border-gray-300 px-3 py-2 text-sm shadow-sm focus:border-brand-500 focus:outline-none focus:ring-4 focus:ring-brand-100"
                            {...register('name', { required: 'Name is required' })}
                        />
                        {errors.name && <p className="mt-1 text-xs text-red-600">{errors.name.message}</p>}
                    </div>
                    <div className={noun === 'warehouse' && types.length === 1 ? 'hidden' : ''}>
                        <label className="block text-sm font-medium text-gray-700">Type</label>
                        <select
                            className="mt-1 block w-full rounded-lg border border-gray-300 px-3 py-2 text-sm shadow-sm focus:border-brand-500 focus:outline-none focus:ring-4 focus:ring-brand-100"
                            {...register('departmentTypeId', { required: 'Type is required' })}
                        >
                            <option value="">Select type...</option>
                            {types.map((t) => (
                                <option key={t.id} value={t.id}>{t.name}</option>
                            ))}
                        </select>
                        {errors.departmentTypeId && <p className="mt-1 text-xs text-red-600">{errors.departmentTypeId.message}</p>}
                    </div>
                </div>
                <div>
                    <label className="block text-sm font-medium text-gray-700">Description</label>
                    <input
                        className="mt-1 block w-full rounded-lg border border-gray-300 px-3 py-2 text-sm shadow-sm focus:border-brand-500 focus:outline-none focus:ring-4 focus:ring-brand-100"
                        {...register('description')}
                    />
                </div>
                <div className="flex justify-end gap-2 pt-2">
                    <button type="button" onClick={onClose} className="rounded-lg border border-gray-300 px-3 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50">Cancel</button>
                    <button type="submit" disabled={isSubmitting} className="rounded-lg bg-brand-gradient px-3 py-2 text-sm font-medium text-white hover:brightness-110 disabled:opacity-50">
                        {isSubmitting ? 'Creating...' : 'Create'}
                    </button>
                </div>
            </form>
        </div>
    );
}
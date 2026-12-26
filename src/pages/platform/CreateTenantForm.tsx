import { useMutation, useQuery } from '@tanstack/react-query';
import { useForm, useWatch } from 'react-hook-form';
import { Wand2 } from 'lucide-react';
import { toast } from 'sonner';
import { modulesApi } from '../../api/security';
import { tenantsApi } from '../../api/tenants';
import { getApiError } from '../../api/client';
import type { CreateTenantRequest, Module } from '../../types/api';

/** A new company: its name, who owns it, and which modules it starts with. */
export function CreateTenantForm({ onClose, onCreated }: { onClose: () => void; onCreated: (tenantId: string) => void }) {
    const { data: modules } = useQuery({ queryKey: ['modules'], queryFn: modulesApi.getAll });
    if (!modules) return null;
    return <Form modules={modules.filter((m) => !m.isMain)} onClose={onClose} onCreated={onCreated} />;
}

function Form({ modules, onClose, onCreated }: { modules: Module[]; onClose: () => void; onCreated: (tenantId: string) => void }) {
    const { register, handleSubmit, setValue, control, formState: { errors, isSubmitting } } = useForm<CreateTenantRequest>({
        defaultValues: { modules: modules.map((m) => m.code) },
    });

    const name = useWatch({ control, name: 'name' })?.trim();

    const suggest = useMutation({
        mutationFn: () => tenantsApi.suggestCode(name),
        onSuccess: (code) => setValue('code', code, { shouldValidate: true, shouldDirty: true }),
        onError: (error) => toast.error(getApiError(error).detail ?? 'Could not generate a code'),
    });

    const onSubmit = async (data: CreateTenantRequest) => {
        try {
            const tenant = await tenantsApi.create(data);
            toast.success(`Tenant "${tenant.name}" created`);
            onCreated(tenant.id);
        } catch (error) {
            toast.error(getApiError(error).detail ?? 'Failed to create tenant');
        }
    };

    return (
        <div className="rounded-lg border border-gray-200 bg-white p-5">
            <h2 className="mb-4 font-medium text-gray-900">New tenant</h2>
            <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
                <div className="grid gap-3 sm:grid-cols-2">
                    <div>
                        <label htmlFor="name" className="block text-sm font-medium text-gray-700">Name</label>
                        <input
                            id="name"
                            className="mt-1 block w-full rounded-lg border border-gray-300 px-3 py-2 text-sm shadow-sm focus:border-brand-500 focus:outline-none focus:ring-4 focus:ring-brand-100"
                            {...register('name', { required: 'Name is required' })}
                        />
                        {errors.name && <p className="mt-1 text-xs text-red-600">{errors.name.message}</p>}
                    </div>
                    <div>
                        <label htmlFor="code" className="block text-sm font-medium text-gray-700">Code</label>
                        <div className="mt-1 flex gap-2">
                            <input
                                id="code"
                                placeholder="e.g. acme"
                                className="block w-full min-w-0 rounded-lg border border-gray-300 px-3 py-2 text-sm lowercase shadow-sm placeholder:normal-case focus:border-brand-500 focus:outline-none focus:ring-4 focus:ring-brand-100"
                                {...register('code', {
                                    required: 'Code is required',
                                    maxLength: { value: 10, message: 'At most 10 characters' },
                                })}
                            />
                            <button
                                type="button"
                                onClick={() => suggest.mutate()}
                                disabled={!name || suggest.isPending}
                                title={name ? 'Make a code from the name' : 'Enter the name first'}
                                className="inline-flex shrink-0 items-center gap-1.5 rounded-lg border border-gray-300 px-3 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50 disabled:opacity-50"
                            >
                                <Wand2 className="h-4 w-4" />
                                Generate
                            </button>
                        </div>
                        {errors.code && <p className="mt-1 text-xs text-red-600">{errors.code.message}</p>}
                    </div>
                </div>

                <div>
                    <label htmlFor="ownerEmail" className="block text-sm font-medium text-gray-700">Owner's email</label>
                    <input
                        id="ownerEmail"
                        type="email"
                        placeholder="person@example.com"
                        className="mt-1 block w-full rounded-lg border border-gray-300 px-3 py-2 text-sm shadow-sm focus:border-brand-500 focus:outline-none focus:ring-4 focus:ring-brand-100"
                        {...register('ownerEmail', { required: "Owner's email is required" })}
                    />
                    {errors.ownerEmail
                        ? <p className="mt-1 text-xs text-red-600">{errors.ownerEmail.message}</p>
                        : <p className="mt-1 text-xs text-gray-500">Must already have an account. Gets full control of the company.</p>}
                </div>

                <fieldset>
                    <legend className="text-sm font-medium text-gray-700">Modules</legend>
                    <div className="mt-1.5 space-y-1.5">
                        {modules.map((m) => (
                            <label key={m.code} className="flex items-start gap-2 text-sm text-gray-700">
                                <input type="checkbox" value={m.code} className="mt-0.5 rounded border-gray-300" {...register('modules')} />
                                <span>
                                    <span className="font-medium">{m.name}</span>
                                    <span className="block text-xs text-gray-500">{m.description}</span>
                                </span>
                            </label>
                        ))}
                    </div>
                </fieldset>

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

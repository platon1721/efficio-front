import { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { MessageSquare, Plus, Tag, Trash2, Building2 } from 'lucide-react';
import { toast } from 'sonner';
import { useAccess } from '../../access/AccessProvider';
import { feedbackApi } from '../../api/feedback';
import { getApiError } from '../../api/client';
import { timeAgo } from '../../utils/timeAgo';
import { CreateFeedbackModal } from './CreateFeedbackModal';

/**
 * Feedback list for the active tenant. Available when a context is chosen
 * (a specific department) — the department is preselected in the create form.
 * In all-contexts mode we use the first tenant the user works in.
 */
export function FeedbackPage() {
    const { context, activeTenant, activeDepartment, isAllContexts } = useAccess();
    const [showCreate, setShowCreate] = useState(false);
    const queryClient = useQueryClient();

    // Resolve which tenant to show: active department's tenant, else the first
    // tenant the user works in.
    const tenant = activeTenant ?? context?.tenants.find((t) => t.workDepartments.length > 0) ?? null;
    const tenantId = tenant?.tenantId;

    const { data: items, isLoading } = useQuery({
        queryKey: ['feedback', tenantId],
        queryFn: () => feedbackApi.getByTenant(tenantId!),
        enabled: !!tenantId,
    });

    const handleDelete = async (id: string) => {
        if (!tenantId) return;
        if (!confirm('Delete this feedback?')) return;
        try {
            await feedbackApi.remove(tenantId, id);
            toast.success('Deleted');
            queryClient.invalidateQueries({ queryKey: ['feedback', tenantId] });
        } catch (error) {
            toast.error(getApiError(error).detail ?? 'Failed');
        }
    };

    if (!tenantId) {
        return (
            <div className="rounded-lg border border-dashed border-gray-300 p-8 text-center">
                <MessageSquare className="mx-auto h-8 w-8 text-gray-300" />
                <p className="mt-2 text-sm text-gray-500">
                    You don't work anywhere yet. Feedback is available once you belong to a department.
                </p>
            </div>
        );
    }

    return (
        <div className="space-y-6">
            <div className="flex items-center justify-between">
                <div>
                    <h1 className="text-2xl font-bold text-gray-900">Feedback</h1>
                    <p className="text-sm text-gray-500">
                        {tenant?.name}
                        {isAllContexts ? ' · all departments' : activeDepartment ? ` · ${activeDepartment.name}` : ''}
                    </p>
                </div>
                <button
                    onClick={() => setShowCreate(true)}
                    className="inline-flex items-center gap-1.5 rounded-md bg-emerald-600 px-3 py-2 text-sm font-medium text-white hover:bg-emerald-700"
                >
                    <Plus className="h-4 w-4" />
                    Add feedback
                </button>
            </div>

            {isLoading ? (
                <p className="text-sm text-gray-500">Loading…</p>
            ) : items && items.length > 0 ? (
                <div className="space-y-3">
                    {items.map((f) => (
                        <div key={f.id} className="rounded-xl border border-gray-200 bg-white p-5">
                            <div className="flex items-start justify-between gap-3">
                                <div className="flex-1">
                                    <h3 className="font-semibold text-gray-900">{f.title}</h3>
                                    <p className="mt-1 whitespace-pre-wrap text-sm text-gray-600">{f.body}</p>
                                </div>
                                <button
                                    onClick={() => handleDelete(f.id)}
                                    className="rounded p-1.5 text-gray-400 hover:bg-red-50 hover:text-red-600"
                                >
                                    <Trash2 className="h-4 w-4" />
                                </button>
                            </div>

                            {/* Departments */}
                            {f.departments.length > 0 && (
                                <div className="mt-3 flex flex-wrap gap-1.5">
                                    {f.departments.map((d) => (
                                        <span key={d.departmentId} className="inline-flex items-center gap-1 rounded-md bg-blue-50 px-2 py-0.5 text-xs text-blue-700">
                      <Building2 className="h-3 w-3" />
                                            {d.name}
                    </span>
                                    ))}
                                </div>
                            )}

                            {/* Tags */}
                            {f.tags.length > 0 && (
                                <div className="mt-2 flex flex-wrap gap-1.5">
                                    {f.tags.map((t) => (
                                        <span key={t} className="inline-flex items-center gap-1 rounded-md bg-gray-100 px-2 py-0.5 text-xs text-gray-600">
                      <Tag className="h-3 w-3" />
                                            {t}
                    </span>
                                    ))}
                                </div>
                            )}

                            {/* Author + time */}
                            <div className="mt-3 flex items-center gap-2 text-xs text-gray-400">
                                {f.authorName && <span className="font-medium text-gray-600">{f.authorName}</span>}
                                <span>·</span>
                                <span>{timeAgo(f.createdAt)}</span>
                            </div>
                        </div>
                    ))}
                </div>
            ) : (
                <div className="rounded-lg border border-dashed border-gray-300 p-8 text-center">
                    <MessageSquare className="mx-auto h-8 w-8 text-gray-300" />
                    <p className="mt-2 text-sm text-gray-500">No feedback yet. Add the first one!</p>
                </div>
            )}

            {showCreate && (
                <CreateFeedbackModal
                    tenantId={tenantId}
                    defaultDepartmentId={activeDepartment?.departmentId}
                    onClose={() => setShowCreate(false)}
                    onCreated={() => {
                        setShowCreate(false);
                        queryClient.invalidateQueries({ queryKey: ['feedback', tenantId] });
                    }}
                />
            )}
        </div>
    );
}
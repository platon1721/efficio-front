import { Overlay } from '../../components/ui';
import { useState } from 'react';
import { useQuery, useMutation } from '@tanstack/react-query';
import { MessageSquarePlus, X, Plus, Building2 } from 'lucide-react';
import { toast } from 'sonner';
import { departmentsApi } from '../../api/departments';
import { feedbackApi } from '../../api/feedback';
import { getApiError } from '../../api/client';

/**
 * Create-feedback form. The author department (where the person is writing
 * FROM) comes from the active context and is shown read-only. The user picks
 * which departments the feedback is ABOUT, plus optional tags.
 */
export function CreateFeedbackModal({
                                        tenantId,
                                        authorDepartmentId,
                                        authorDepartmentName,
                                        onClose,
                                        onCreated,
                                    }: {
    tenantId: string;
    authorDepartmentId: string;
    authorDepartmentName: string;
    onClose: () => void;
    onCreated: () => void;
}) {
    const [title, setTitle] = useState('');
    const [body, setBody] = useState('');
    const [departmentIds, setDepartmentIds] = useState<string[]>([]);
    const [tags, setTags] = useState<string[]>([]);
    const [tagInput, setTagInput] = useState('');

    const { data: departments } = useQuery({
        queryKey: ['departments', tenantId],
        queryFn: () => departmentsApi.getAll(tenantId),
    });

    const create = useMutation({
        mutationFn: () =>
            feedbackApi.create(tenantId, {
                title: title.trim(),
                body: body.trim(),
                authorDepartmentId,
                tags,
                departmentIds,
            }),
        onSuccess: () => {
            toast.success('Feedback added');
            onCreated();
        },
        onError: (error) => toast.error(getApiError(error).detail ?? 'Could not add'),
    });

    const toggleDepartment = (id: string) => {
        setDepartmentIds((prev) =>
            prev.includes(id) ? prev.filter((d) => d !== id) : [...prev, id]
        );
    };

    const addTag = () => {
        const t = tagInput.trim();
        if (t && !tags.includes(t)) setTags([...tags, t]);
        setTagInput('');
    };

    const removeTag = (t: string) => setTags(tags.filter((x) => x !== t));

    const canSubmit = title.trim() && body.trim() && departmentIds.length > 0;

    const dirty = !!(title.trim() || body.trim() || tags.length || tagInput.trim() || departmentIds.length);

    return (
        <Overlay onDismiss={onClose} dirty={dirty}>
            <div className="flex max-h-[90vh] w-full max-w-lg flex-col rounded-lg bg-white shadow-xl">
                <div className="flex items-center justify-between border-b border-gray-100 px-5 py-4">
                    <h2 className="flex items-center gap-2 font-semibold text-gray-900">
                        <MessageSquarePlus className="h-5 w-5 text-emerald-600" />
                        New feedback
                    </h2>
                    <button onClick={onClose} className="rounded p-1 text-gray-400 hover:bg-gray-100">
                        <X className="h-4 w-4" />
                    </button>
                </div>

                <div className="space-y-4 overflow-y-auto p-5">
                    {/* Author department — from context, read-only */}
                    <div className="flex items-center gap-2 rounded-md bg-gray-50 px-3 py-2 text-sm">
                        <Building2 className="h-4 w-4 text-gray-400" />
                        <span className="text-gray-500">Writing from</span>
                        <span className="font-medium text-gray-900">{authorDepartmentName}</span>
                    </div>

                    {/* Title */}
                    <div>
                        <label className="block text-sm font-medium text-gray-700">Title</label>
                        <input
                            value={title}
                            onChange={(e) => setTitle(e.target.value)}
                            placeholder="e.g. Bowling machine broken on lane 2"
                            className="mt-1 block w-full rounded-md border border-gray-300 px-3 py-2 text-sm shadow-sm focus:border-emerald-500 focus:outline-none focus:ring-1 focus:ring-emerald-500"
                        />
                    </div>

                    {/* Body */}
                    <div>
                        <label className="block text-sm font-medium text-gray-700">Description</label>
                        <textarea
                            value={body}
                            onChange={(e) => setBody(e.target.value)}
                            rows={4}
                            placeholder="Describe what happened…"
                            className="mt-1 block w-full rounded-md border border-gray-300 px-3 py-2 text-sm shadow-sm focus:border-emerald-500 focus:outline-none focus:ring-1 focus:ring-emerald-500"
                        />
                    </div>

                    {/* About which departments */}
                    <div>
                        <label className="block text-sm font-medium text-gray-700">
                            About which departments <span className="text-gray-400">(at least one)</span>
                        </label>
                        <div className="mt-1.5 flex flex-wrap gap-2">
                            {(departments ?? []).map((d) => {
                                const selected = departmentIds.includes(d.id);
                                return (
                                    <button
                                        key={d.id}
                                        type="button"
                                        onClick={() => toggleDepartment(d.id)}
                                        className={`rounded-full border px-3 py-1 text-sm ${
                                            selected
                                                ? 'border-emerald-500 bg-emerald-50 text-emerald-700'
                                                : 'border-gray-300 text-gray-600 hover:bg-gray-50'
                                        }`}
                                    >
                                        {d.name}
                                    </button>
                                );
                            })}
                            {(departments ?? []).length === 0 && (
                                <p className="text-xs text-gray-400">No departments in this tenant.</p>
                            )}
                        </div>
                    </div>

                    {/* Tags */}
                    <div>
                        <label className="block text-sm font-medium text-gray-700">
                            Tags <span className="text-gray-400">(optional)</span>
                        </label>
                        <div className="mt-1.5 flex gap-2">
                            <input
                                value={tagInput}
                                onChange={(e) => setTagInput(e.target.value)}
                                onKeyDown={(e) => {
                                    if (e.key === 'Enter') { e.preventDefault(); addTag(); }
                                }}
                                placeholder="e.g. lane 2, jam…"
                                className="flex-1 rounded-md border border-gray-300 px-3 py-2 text-sm shadow-sm focus:border-emerald-500 focus:outline-none focus:ring-1 focus:ring-emerald-500"
                            />
                            <button
                                type="button"
                                onClick={addTag}
                                className="flex items-center gap-1 rounded-md border border-gray-300 px-3 py-2 text-sm text-gray-600 hover:bg-gray-50"
                            >
                                <Plus className="h-4 w-4" /> Add
                            </button>
                        </div>
                        {tags.length > 0 && (
                            <div className="mt-2 flex flex-wrap gap-1.5">
                                {tags.map((t) => (
                                    <span key={t} className="inline-flex items-center gap-1 rounded-md bg-gray-100 px-2 py-0.5 text-xs text-gray-700">
                    {t}
                                        <button onClick={() => removeTag(t)} className="text-gray-400 hover:text-gray-600">
                      <X className="h-3 w-3" />
                    </button>
                  </span>
                                ))}
                            </div>
                        )}
                    </div>
                </div>

                <div className="flex justify-end gap-2 border-t border-gray-100 px-5 py-4">
                    <button onClick={onClose} className="rounded-md border border-gray-300 px-3 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50">
                        Cancel
                    </button>
                    <button
                        onClick={() => create.mutate()}
                        disabled={!canSubmit || create.isPending}
                        className="rounded-md bg-emerald-600 px-3 py-2 text-sm font-medium text-white hover:bg-emerald-700 disabled:opacity-50"
                    >
                        {create.isPending ? 'Saving…' : 'Add feedback'}
                    </button>
                </div>
            </div>
        </Overlay>
    );
}
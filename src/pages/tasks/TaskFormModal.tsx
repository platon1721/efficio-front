import { Overlay } from '../../components/ui';
import { useMemo, useState } from 'react';
import { useQuery, useMutation } from '@tanstack/react-query';
import { ClipboardList, X, CalendarClock, MessageSquare } from 'lucide-react';
import { toast } from 'sonner';
import { departmentsApi } from '../../api/departments';
import { departmentMembersApi } from '../../api/departmentMembers';
import { membersApi } from '../../api/members';
import { tasksApi } from '../../api/tasks';
import { getApiError } from '../../api/client';
import type { RepeatScope, Task, TaskPriority } from '../../types/api';
import { RepeatScopeDialog } from '../../components/tasks/RepeatScopeDialog';
import { PeoplePicker, type PersonOption } from '../../components/tasks/PeoplePicker';
import { toLocalInput, fromLocalInput, formatDateTime } from '../../utils/dateTime';

export type TaskFormMode =
    | { kind: 'create'; parent?: Task; defaultDepartmentId?: string; fromFeedback?: FeedbackSource }
    | { kind: 'edit'; task: Task };

/** Feedback a new task is created from: prefills the form and links the two. */
export interface FeedbackSource {
    id: string;
    title: string;
    body: string;
    departmentIds: string[];
}

const personName = (p: { firstName?: string; lastName?: string; email: string }) =>
    `${p.firstName ?? ''} ${p.lastName ?? ''}`.trim() || p.email;

/**
 * Create a task (one copy per chosen department), create a subtask (parent's
 * department and schedule), or edit a task. Assignees can be chosen only when
 * the task goes to one department; a task with subtasks has none of its own.
 */
export function TaskFormModal({
    tenantId, mode, onClose, onSaved,
}: {
    tenantId: string;
    mode: TaskFormMode;
    onClose: () => void;
    onSaved: (ids: string[]) => void;
}) {
    const editing = mode.kind === 'edit' ? mode.task : undefined;
    const parent = mode.kind === 'create' ? mode.parent : undefined;
    const isSubTask = !!parent || !!editing?.parentTaskId;
    const isContainer = !!editing?.isContainer;
    const fromFeedback = mode.kind === 'create' ? mode.fromFeedback : undefined;

    const [title, setTitle] = useState(editing?.title ?? fromFeedback?.title ?? '');
    const [description, setDescription] = useState(editing?.description ?? fromFeedback?.body ?? '');
    // A new subtask starts with its parent's dates as a suggestion; it can have its own.
    const [startAt, setStartAt] = useState(editing ? toLocalInput(editing.startAt) : '');
    const [deadline, setDeadline] = useState(editing ? toLocalInput(editing.deadline) : parent ? toLocalInput(parent.deadline) : '');
    const [priority, setPriority] = useState<TaskPriority>(editing?.priority ?? parent?.priority ?? 'Medium');
    const [departmentIds, setDepartmentIds] = useState<string[]>(() => {
        if (editing) return [editing.departmentId];
        if (parent) return [parent.departmentId];
        if (fromFeedback) return fromFeedback.departmentIds.slice(0, 1);
        return mode.kind === 'create' && mode.defaultDepartmentId ? [mode.defaultDepartmentId] : [];
    });
    const [assigneeIds, setAssigneeIds] = useState<string[]>(
        editing && !editing.isContainer ? editing.assignees.map((a) => a.userId) : [],
    );
    const [reviewerId, setReviewerId] = useState(editing?.reviewer?.userId ?? parent?.reviewer?.userId ?? '');

    const singleDepartment = departmentIds.length === 1 ? departmentIds[0] : undefined;
    const canPickAssignees = !!singleDepartment && !isContainer;

    const { data: departments = [] } = useQuery({
        queryKey: ['departments', tenantId],
        queryFn: () => departmentsApi.getAll(tenantId),
        enabled: !isSubTask && !editing,
    });

    const { data: departmentMembers = [] } = useQuery({
        queryKey: ['department-members', tenantId, singleDepartment],
        queryFn: () => departmentMembersApi.getByDepartment(tenantId, singleDepartment!),
        enabled: canPickAssignees,
    });

    const { data: tenantMembers = [] } = useQuery({
        queryKey: ['members', tenantId],
        queryFn: () => membersApi.getByTenant(tenantId),
    });

    const departmentOptions: PersonOption[] = departments.map((d) => ({ id: d.id, name: d.name }));
    const assigneeOptions: PersonOption[] = useMemo(
        () => departmentMembers.map((m) => ({ id: m.userId, name: personName(m) })),
        [departmentMembers],
    );
    const reviewerOptions = tenantMembers
        .filter((m) => m.status === 'Active' && !assigneeIds.includes(m.userId))
        .map((m) => ({ id: m.userId, name: personName(m) }));

    // A repeat (or a subtask of one) asks whether later repeats change too.
    const repeating = !!(editing?.isRecurring || parent?.isRecurring);
    const [askScope, setAskScope] = useState(false);

    const save = useMutation({
        mutationFn: async (scope: RepeatScope): Promise<string[]> => {
            const common = {
                title: title.trim(),
                description: description.trim() || undefined,
                priority,
                assigneeIds: canPickAssignees ? assigneeIds : [],
                reviewerId: reviewerId || undefined,
                // A task with subtasks takes its dates from them.
                startAt: isContainer ? undefined : fromLocalInput(startAt),
                deadline: isContainer ? undefined : fromLocalInput(deadline),
            };
            if (editing) {
                await tasksApi.update(tenantId, editing.id, { ...common, scope });
                return [editing.id];
            }
            const created = await tasksApi.create(tenantId, {
                ...common,
                parentTaskId: parent?.id,
                departmentIds: parent ? [] : departmentIds,
                relatedFeedbackId: fromFeedback?.id,
                scope: parent ? scope : undefined,
            });
            return created.ids;
        },
        onSuccess: (ids, scope) => {
            const later = scope === 'following' ? ' here and in later repeats' : '';
            toast.success(editing ? `Task updated${later}` : parent ? `Subtask added${later}` : ids.length > 1 ? `${ids.length} tasks created` : 'Task created');
            onSaved(ids);
        },
        onError: (e) => toast.error(getApiError(e).detail ?? 'Could not save the task'),
    });

    const canSubmit =
        title.trim().length > 0
        && (isContainer || deadline)
        && (isSubTask || editing || departmentIds.length > 0);

    const heading = editing ? 'Edit task' : parent ? 'New subtask' : 'New task';

    // Ask before throwing away anything typed.
    const snapshot = JSON.stringify([title, description, startAt, deadline, priority, departmentIds, assigneeIds, reviewerId]);
    const [initial] = useState(snapshot);
    const dirty = snapshot !== initial;

    return (
        <Overlay onDismiss={onClose} dirty={dirty}>
            <div className="flex max-h-[90vh] w-full max-w-lg flex-col rounded-lg bg-white shadow-xl">
                <div className="flex items-center justify-between border-b border-gray-100 px-5 py-4">
                    <h2 className="flex items-center gap-2 font-semibold text-gray-900">
                        <ClipboardList className="h-5 w-5 text-brand-600" />
                        {heading}
                    </h2>
                    <button onClick={onClose} className="rounded p-1 text-gray-400 hover:bg-gray-100">
                        <X className="h-4 w-4" />
                    </button>
                </div>

                <div className="space-y-4 overflow-y-auto p-5">
                    {parent && (
                        <p className="rounded-md bg-gray-50 px-3 py-2 text-xs text-gray-600">
                            Part of <span className="font-semibold">{parent.title}</span>
                        </p>
                    )}
                    {fromFeedback && (
                        <p className="flex items-start gap-2 rounded-lg bg-indigo-50 px-3 py-2 text-xs text-indigo-800">
                            <MessageSquare className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                            <span>
                                From feedback <span className="font-semibold">{fromFeedback.title}</span>. The feedback moves to
                                In progress now and closes when this task is done.
                            </span>
                        </p>
                    )}

                    <div>
                        <label className="block text-sm font-medium text-gray-700">Title <span className="text-red-500">*</span></label>
                        <input
                            value={title}
                            onChange={(e) => setTitle(e.target.value)}
                            maxLength={200}
                            placeholder="e.g. Clean the shelves in bar 2"
                            className="mt-1 block w-full rounded-lg border border-gray-300 px-3 py-2 text-sm focus:border-brand-500 focus:outline-none focus:ring-4 focus:ring-brand-100"
                        />
                    </div>

                    <div>
                        <label className="block text-sm font-medium text-gray-700">Description</label>
                        <textarea
                            value={description}
                            onChange={(e) => setDescription(e.target.value)}
                            rows={3}
                            maxLength={4000}
                            className="mt-1 block w-full rounded-lg border border-gray-300 px-3 py-2 text-sm focus:border-brand-500 focus:outline-none focus:ring-4 focus:ring-brand-100"
                        />
                    </div>

                    {isContainer ? (
                        <p className="flex items-center gap-2 rounded-md bg-gray-50 px-3 py-2 text-xs text-gray-600">
                            <CalendarClock className="h-4 w-4 text-gray-400" />
                            Dates come from the subtasks: {formatDateTime(editing?.startAt)} – {formatDateTime(editing?.deadline)}
                        </p>
                    ) : (
                        <div className="grid grid-cols-2 gap-3">
                            <div>
                                <label className="block text-sm font-medium text-gray-700">Starts</label>
                                <input
                                    type="datetime-local"
                                    value={startAt}
                                    onChange={(e) => setStartAt(e.target.value)}
                                    className="mt-1 block w-full rounded-lg border border-gray-300 px-3 py-2 text-sm focus:border-brand-500 focus:outline-none focus:ring-4 focus:ring-brand-100"
                                />
                                {!startAt && <p className="mt-1 text-xs text-gray-400">Empty = active right away</p>}
                            </div>
                            <div>
                                <label className="block text-sm font-medium text-gray-700">Deadline <span className="text-red-500">*</span></label>
                                <input
                                    type="datetime-local"
                                    value={deadline}
                                    onChange={(e) => setDeadline(e.target.value)}
                                    className="mt-1 block w-full rounded-lg border border-gray-300 px-3 py-2 text-sm focus:border-brand-500 focus:outline-none focus:ring-4 focus:ring-brand-100"
                                />
                            </div>
                        </div>
                    )}

                    <div>
                        <label className="block text-sm font-medium text-gray-700">Priority</label>
                        <select
                            value={priority}
                            onChange={(e) => setPriority(e.target.value as TaskPriority)}
                            className="mt-1 block w-full rounded-lg border border-gray-300 px-3 py-2 text-sm focus:border-brand-500 focus:outline-none focus:ring-4 focus:ring-brand-100"
                        >
                            <option value="Low">Low</option>
                            <option value="Medium">Medium</option>
                            <option value="High">High</option>
                        </select>
                    </div>

                    {!isSubTask && !editing && (
                        <div>
                            <label className="block text-sm font-medium text-gray-700">
                                {fromFeedback ? 'Department' : 'Departments'} <span className="text-red-500">*</span>
                            </label>
                            <div className="mt-1">
                                <PeoplePicker
                                    options={departmentOptions}
                                    value={departmentIds}
                                    onChange={(ids) => {
                                        // A task from feedback goes to exactly one department.
                                        const next = fromFeedback ? ids.slice(-1) : ids;
                                        setDepartmentIds(next);
                                        if (next.length !== 1) setAssigneeIds([]);
                                    }}
                                    placeholder={fromFeedback && departmentIds.length ? 'Change department…' : 'Add a department…'}
                                />
                            </div>
                            {departmentIds.length > 1 && (
                                <p className="mt-1 text-xs text-brand-600">
                                    Each department gets its own copy, free for its members to claim.
                                </p>
                            )}
                        </div>
                    )}

                    {isContainer ? (
                        <p className="rounded-md bg-gray-50 px-3 py-2 text-xs text-gray-600">
                            This task is split into subtasks, so people are assigned on the subtasks.
                        </p>
                    ) : canPickAssignees && (
                        <div>
                            <label className="block text-sm font-medium text-gray-700">Assignees</label>
                            <div className="mt-1">
                                <PeoplePicker
                                    options={assigneeOptions}
                                    value={assigneeIds}
                                    onChange={setAssigneeIds}
                                    exclude={reviewerId ? [reviewerId] : []}
                                    placeholder="Add an assignee…"
                                />
                            </div>
                            {assigneeIds.length === 0 && (
                                <p className="mt-1 text-xs text-gray-400">Nobody chosen = anyone in the department can claim it.</p>
                            )}
                        </div>
                    )}

                    {!isContainer && (
                        <div>
                            <label className="block text-sm font-medium text-gray-700">Reviewer</label>
                            <select
                                value={reviewerId}
                                onChange={(e) => setReviewerId(e.target.value)}
                                className="mt-1 block w-full rounded-lg border border-gray-300 px-3 py-2 text-sm focus:border-brand-500 focus:outline-none focus:ring-4 focus:ring-brand-100"
                            >
                                <option value="">No review — done when submitted</option>
                                {reviewerOptions.map((o) => <option key={o.id} value={o.id}>{o.name}</option>)}
                            </select>
                        </div>
                    )}
                </div>

                <div className="flex justify-end gap-2 border-t border-gray-100 px-5 py-4">
                    <button onClick={onClose} className="rounded-lg border border-gray-300 px-3 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50">
                        Cancel
                    </button>
                    <button
                        onClick={() => (repeating ? setAskScope(true) : save.mutate('this'))}
                        disabled={!canSubmit || save.isPending}
                        className="rounded-lg bg-brand-gradient px-3 py-2 text-sm font-medium text-white hover:brightness-110 disabled:opacity-50"
                    >
                        {save.isPending ? 'Saving…' : editing ? 'Save changes' : parent ? 'Add subtask' : 'Create task'}
                    </button>
                </div>
            </div>
            {askScope && (
                <RepeatScopeDialog
                    title={editing ? 'Save changes' : 'Add subtask'}
                    action={editing ? 'Save' : 'Add'}
                    busy={save.isPending}
                    onConfirm={(scope) => { setAskScope(false); save.mutate(scope); }}
                    onClose={() => setAskScope(false)}
                />
            )}
        </Overlay>
    );
}

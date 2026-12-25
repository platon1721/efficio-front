import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import {
    X, ClipboardCheck, ListTree, Plus, Trash2, Info, EyeOff, Check, Loader2, AlertCircle, MessageSquare, Send, Repeat,
} from 'lucide-react';
import { toast } from 'sonner';
import { Overlay } from '../../components/ui';
import { PeoplePicker, type PersonOption } from '../../components/tasks/PeoplePicker';
import { departmentsApi } from '../../api/departments';
import { departmentMembersApi } from '../../api/departmentMembers';
import { membersApi } from '../../api/members';
import { tasksApi } from '../../api/tasks';
import { getApiError } from '../../api/client';
import type { Recurrence, SaveDraftRequest, Task, TaskPriority } from '../../types/api';
import { RecurrenceEditor } from '../../components/tasks/RecurrenceEditor';
import { cleanRecurrence, defaultRecurrence, describeRecurrence, recurrenceProblem } from '../../components/tasks/recurrence';
import { toLocalInput, fromLocalInput, formatDateTime } from '../../utils/dateTime';
import { timeAgo } from '../../utils/timeAgo';
import type { FeedbackSource } from './TaskFormModal';

type Kind = 'single' | 'complex';

interface SubDraft {
    key: string;
    id?: string;
    title: string;
    startAt: string;
    deadline: string;
    priority: TaskPriority;
    assigneeIds: string[];
    reviewerId: string;
}

type SaveState = { kind: 'idle' } | { kind: 'saving' } | { kind: 'saved'; at: string } | { kind: 'error'; message: string };

const personName = (p: { firstName?: string; lastName?: string; email: string }) =>
    `${p.firstName ?? ''} ${p.lastName ?? ''}`.trim() || p.email;
const newKey = () => Math.random().toString(36).slice(2, 10);
const input = 'mt-1 block w-full rounded-lg border border-gray-300 px-3 py-2 text-sm focus:border-brand-400 focus:outline-none focus:ring-2 focus:ring-brand-100';
const label = 'block text-sm font-medium text-gray-700';

/**
 * Create a task as a draft: a single task or a task with subtasks. The draft
 * saves itself while you type (once it has a title and one department), so
 * nothing is lost, and nobody else sees it until you publish. Publishing checks
 * everything and makes the task and its subtasks live at once.
 * With several departments a single task is created directly, one copy each.
 */
export function TaskComposer({
    tenantId, draft, defaultDepartmentId, fromFeedback, onClose, onPublished,
}: {
    tenantId: string;
    /** An existing draft to continue. */
    draft?: Task;
    defaultDepartmentId?: string;
    fromFeedback?: FeedbackSource;
    onClose: (changed: boolean) => void;
    onPublished: (ids: string[]) => void;
}) {
    const [draftId, setDraftId] = useState<string | undefined>(draft?.id);
    const [kind, setKind] = useState<Kind>(draft && draft.subTasks.length > 0 ? 'complex' : 'single');
    const [title, setTitle] = useState(draft?.title ?? fromFeedback?.title ?? '');
    const [description, setDescription] = useState(draft?.description ?? fromFeedback?.body ?? '');
    const [departmentIds, setDepartmentIds] = useState<string[]>(() => {
        if (draft) return [draft.departmentId];
        if (fromFeedback?.departmentIds.length) return fromFeedback.departmentIds.slice(0, 1);
        return defaultDepartmentId ? [defaultDepartmentId] : [];
    });
    const [startAt, setStartAt] = useState(toLocalInput(draft?.startAt));
    const [deadline, setDeadline] = useState(toLocalInput(draft?.deadline));
    const [priority, setPriority] = useState<TaskPriority>(draft?.priority ?? 'Medium');
    const [assigneeIds, setAssigneeIds] = useState<string[]>(draft && draft.subTasks.length === 0 ? draft.assignees.map((a) => a.userId) : []);
    const [reviewerId, setReviewerId] = useState(draft?.reviewer?.userId ?? '');
    const [subtasks, setSubtasks] = useState<SubDraft[]>(
        () => draft?.subTasks.map((s) => ({
            key: s.id, id: s.id, title: s.title, priority: s.priority,
            startAt: toLocalInput(s.startAt), deadline: toLocalInput(s.deadline),
            assigneeIds: s.assignees.map((a) => a.userId), reviewerId: s.reviewer?.userId ?? '',
        })) ?? [],
    );
    const [recurrence, setRecurrence] = useState<Recurrence | null>(draft?.recurrence ? cleanRecurrence(draft.recurrence) : null);
    const relatedFeedbackId = draft?.relatedFeedbackId ?? fromFeedback?.id;
    const [save, setSave] = useState<SaveState>(draft?.updatedAt ? { kind: 'saved', at: draft.updatedAt } : { kind: 'idle' });
    const [publishing, setPublishing] = useState(false);

    const complex = kind === 'complex';
    const department = departmentIds.length === 1 ? departmentIds[0] : undefined;
    const multi = departmentIds.length > 1;
    const canDraft = !!title.trim() && !!department;
    // Repeating needs one department and no feedback link (a feedback gets one task).
    const canRepeat = !multi && !relatedFeedbackId;
    const repeating = canRepeat && !!recurrence;

    // ── data for pickers ─────────────────────────────────────
    const { data: departments = [] } = useQuery({ queryKey: ['departments', tenantId], queryFn: () => departmentsApi.getAll(tenantId) });
    const { data: deptMembers = [] } = useQuery({
        queryKey: ['department-members', tenantId, department],
        queryFn: () => departmentMembersApi.getByDepartment(tenantId, department!),
        enabled: !!department,
    });
    const { data: tenantMembers = [] } = useQuery({ queryKey: ['members', tenantId], queryFn: () => membersApi.getByTenant(tenantId) });
    const departmentOptions: PersonOption[] = departments.map((d) => ({ id: d.id, name: d.name }));
    const memberOptions: PersonOption[] = useMemo(() => deptMembers.map((m) => ({ id: m.userId, name: personName(m) })), [deptMembers]);
    const reviewerOptions = (exclude: string[]) => tenantMembers
        .filter((m) => m.status === 'Active' && !exclude.includes(m.userId))
        .map((m) => ({ id: m.userId, name: personName(m) }));

    // ── autosave ─────────────────────────────────────────────
    const payload = (): SaveDraftRequest => ({
        title: title.trim(),
        description: description.trim() || undefined,
        departmentId: department!,
        startAt: complex ? undefined : fromLocalInput(startAt),
        deadline: complex ? undefined : fromLocalInput(deadline),
        priority,
        assigneeIds: complex ? [] : assigneeIds,
        reviewerId: complex ? undefined : reviewerId || undefined,
        relatedFeedbackId,
        subTasks: complex ? subtasks.map((s) => ({
            id: s.id, clientKey: s.key, title: s.title.trim(), priority: s.priority,
            startAt: fromLocalInput(s.startAt), deadline: fromLocalInput(s.deadline),
            assigneeIds: s.assigneeIds, reviewerId: s.reviewerId || undefined,
        })) : [],
        recurrence: repeating && !recurrenceProblem(recurrence!) ? cleanRecurrence(recurrence!) : null,
    });
    // What a save depends on (ids left out: receiving them must not trigger another save).
    const snapshot = JSON.stringify([kind, title, description, departmentIds, startAt, deadline, priority, assigneeIds, reviewerId,
        subtasks.map((s) => [s.key, s.title, s.startAt, s.deadline, s.priority, s.assigneeIds, s.reviewerId]), repeating ? recurrence : null]);
    const [initialSnapshot] = useState(snapshot);

    const latest = useRef({ payload, draftId, snapshot });
    latest.current = { payload, draftId, snapshot };
    const savedSnapshot = useRef(draft ? snapshot : '');
    const inFlight = useRef<Promise<void> | null>(null);
    const timer = useRef<number | undefined>(undefined);

    const runSave = useCallback(async (): Promise<void> => {
        if (inFlight.current) { await inFlight.current; }
        const { payload: build, draftId: id, snapshot: snap } = latest.current;
        if (snap === savedSnapshot.current) return;
        const body = build();
        setSave({ kind: 'saving' });
        const job = (async () => {
            try {
                const res = id ? await tasksApi.saveDraft(tenantId, id, body) : await tasksApi.createDraft(tenantId, body);
                savedSnapshot.current = snap;
                setDraftId(res.id);
                latest.current.draftId = res.id;
                setSubtasks((prev) => prev.map((s) => (res.subTaskIds[s.key] ? { ...s, id: res.subTaskIds[s.key] } : s)));
                setSave({ kind: 'saved', at: res.savedAt });
            } catch (e) {
                setSave({ kind: 'error', message: getApiError(e).detail ?? 'Could not save the draft' });
            }
        })();
        inFlight.current = job;
        await job;
        inFlight.current = null;
    }, [tenantId]);

    useEffect(() => {
        if (!canDraft || multi || snapshot === savedSnapshot.current) return;
        window.clearTimeout(timer.current);
        timer.current = window.setTimeout(() => { void runSave(); }, 1200);
        return () => window.clearTimeout(timer.current);
    }, [snapshot, canDraft, multi, runSave]);

    /** Save now (if anything is unsaved) and wait for it. */
    const flush = async () => {
        window.clearTimeout(timer.current);
        if (canDraft && !multi) await runSave();
        if (inFlight.current) await inFlight.current;
    };

    // Something new was saved: a changed draft, or one created in this session.
    const changed = snapshot !== initialSnapshot || (!!draftId && !draft);
    const close = async () => {
        await flush();
        onClose(changed);
    };

    // ── actions ──────────────────────────────────────────────
    const missing = [
        !title.trim() && 'a title',
        departmentIds.length === 0 && 'a department',
        !complex && !deadline && 'a deadline',
        complex && subtasks.length === 0 && 'at least one subtask',
        complex && subtasks.some((s) => !s.title.trim()) && 'a title for every subtask',
        complex && subtasks.some((s) => !s.deadline) && 'a deadline for every subtask',
        repeating && !complex && !startAt && 'a start time (each repeat starts then)',
        repeating && complex && subtasks.some((s) => !s.startAt) && 'a start time for every subtask',
        repeating && recurrenceProblem(recurrence!),
    ].filter(Boolean) as string[];

    const publish = async () => {
        setPublishing(true);
        try {
            if (multi) {
                const res = await tasksApi.create(tenantId, {
                    departmentIds, title: title.trim(), description: description.trim() || undefined,
                    startAt: fromLocalInput(startAt), deadline: fromLocalInput(deadline), priority,
                    assigneeIds: [], reviewerId: reviewerId || undefined,
                });
                toast.success(`${res.ids.length} tasks created`);
                onPublished(res.ids);
                return;
            }
            await flush();
            const id = latest.current.draftId;
            if (!id) throw new Error('The draft is not saved yet.');
            await tasksApi.publish(tenantId, id);
            toast.success(repeating ? `Repeating task published — ${describeRecurrence(recurrence!).toLowerCase()}`
                : complex ? `Task and ${subtasks.length} subtasks published` : 'Task published');
            onPublished([id]);
        } catch (e) {
            toast.error(getApiError(e).detail ?? (e instanceof Error ? e.message : 'Could not publish'));
        } finally {
            setPublishing(false);
        }
    };

    const removeDraft = async () => {
        if (!draftId) { onClose(false); return; }
        if (!confirm('Delete this draft? This cannot be undone.')) return;
        window.clearTimeout(timer.current);
        if (inFlight.current) await inFlight.current;
        try {
            await tasksApi.remove(tenantId, draftId);
            toast.success('Draft deleted');
            onClose(true);
        } catch (e) {
            toast.error(getApiError(e).detail ?? 'Could not delete the draft');
        }
    };

    const switchKind = (next: Kind) => {
        if (next === kind) return;
        if (next === 'single' && subtasks.length > 0 && !confirm(`Remove the ${subtasks.length} subtasks?`)) return;
        if (next === 'single') setSubtasks([]);
        if (next === 'complex') {
            setDepartmentIds((ids) => ids.slice(0, 1));
            setSubtasks((s) => s.length ? s : [{ key: newKey(), title: '', startAt, deadline, priority, assigneeIds: assigneeIds, reviewerId }]);
            setAssigneeIds([]);
        }
        setKind(next);
    };

    const patchSub = (key: string, patch: Partial<SubDraft>) =>
        setSubtasks((list) => list.map((s) => (s.key === key ? { ...s, ...patch } : s)));
    // A new subtask suggests the previous one's dates and reviewer.
    const addSub = () => setSubtasks((list) => [...list, {
        key: newKey(), title: '', priority, assigneeIds: [], reviewerId: list.at(-1)?.reviewerId ?? '',
        startAt: list.at(-1)?.startAt ?? '', deadline: list.at(-1)?.deadline ?? '',
    }]);

    // Bring a newly added subtask into view inside its own scroll box.
    const listRef = useRef<HTMLDivElement>(null);
    const subCount = useRef(subtasks.length);
    useEffect(() => {
        if (subtasks.length > subCount.current) {
            const el = listRef.current;
            el?.scrollTo({ top: el.scrollHeight, behavior: 'smooth' });
        }
        subCount.current = subtasks.length;
    }, [subtasks.length]);

    const onDepartments = (ids: string[]) => {
        const next = complex || fromFeedback || draftId ? ids.slice(-1) : ids;
        setDepartmentIds(next);
        if (next[0] !== department) {
            setAssigneeIds([]);
            setSubtasks((list) => list.map((s) => ({ ...s, assigneeIds: [] })));
        }
    };

    const span = useMemo(() => {
        const starts = subtasks.map((s) => s.startAt).filter(Boolean).sort();
        const ends = subtasks.map((s) => s.deadline).filter(Boolean).sort();
        return { start: starts[0], end: ends.at(-1) };
    }, [subtasks]);

    const publishLabel = multi ? `Create ${departmentIds.length} tasks`
        : complex ? `Publish task + ${subtasks.length} subtask${subtasks.length === 1 ? '' : 's'}` : 'Publish task';

    return (
        <Overlay onDismiss={() => void close()} dirty={!canDraft && snapshot !== initialSnapshot}>
            <div className={`flex max-h-[92vh] w-full flex-col overflow-hidden rounded-2xl bg-white shadow-xl ${complex ? 'max-w-5xl lg:h-[92vh]' : 'max-w-2xl'}`}>
                {/* Header */}
                <div className="flex items-center justify-between gap-3 border-b border-gray-100 px-6 py-4">
                    <h2 className="flex items-center gap-2.5 text-lg font-semibold text-gray-900">
                        <ClipboardCheck className="h-5 w-5 text-brand-600" />
                        {draft ? 'Continue draft' : 'New task'}
                    </h2>
                    <div className="flex items-center gap-3">
                        <SaveIndicator state={save} multi={multi} canDraft={canDraft} />
                        {!multi && <span className="rounded-full bg-stone-100 px-2.5 py-0.5 text-xs font-medium text-stone-600">Draft</span>}
                        <button onClick={() => void close()} aria-label="Close" className="rounded p-1 text-gray-400 hover:bg-gray-100"><X className="h-4 w-4" /></button>
                    </div>
                </div>

                {/* With subtasks on a wide screen the two columns scroll on their own; otherwise the body scrolls. */}
                <div className={`min-h-0 flex-1 px-6 py-5 ${complex ? 'flex flex-col overflow-y-auto lg:overflow-hidden' : 'overflow-y-auto'}`}>
                    {/* Kind */}
                    <div className="grid shrink-0 grid-cols-2 gap-3">
                        <KindCard icon={ClipboardCheck} active={!complex} title="Single task" text="One task for one or more people, or free to claim." onClick={() => switchKind('single')} />
                        <KindCard icon={ListTree} active={complex} title="Task with subtasks" text="A larger task split into parts, each with its own people and dates." onClick={() => switchKind('complex')} />
                    </div>

                    {fromFeedback && (
                        <p className="mt-4 flex shrink-0 items-start gap-2 rounded-lg bg-indigo-50 px-3 py-2 text-xs text-indigo-800">
                            <MessageSquare className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                            <span>From feedback <span className="font-semibold">{fromFeedback.title}</span>. It moves to In progress when you publish and closes when the task is done.</span>
                        </p>
                    )}

                    <div className={`mt-5 grid gap-6 ${complex ? 'lg:min-h-0 lg:flex-1 lg:grid-cols-2' : ''}`}>
                        {/* Details */}
                        <section className={`space-y-4 ${complex ? 'lg:overflow-y-auto lg:pr-2' : ''}`}>
                            {complex && <h3 className="text-sm font-semibold text-gray-900">Task details</h3>}
                            <div>
                                <label className={label}>Title <span className="text-red-500">*</span></label>
                                <input value={title} onChange={(e) => setTitle(e.target.value)} maxLength={200} autoFocus={!draft}
                                    placeholder={complex ? 'e.g. Bar deep clean' : 'e.g. Clean the shelves in bar 2'} className={input} />
                            </div>
                            <div>
                                <label className={label}>Description</label>
                                <textarea value={description} onChange={(e) => setDescription(e.target.value)} rows={3} maxLength={4000} className={input} />
                            </div>
                            <div>
                                <label className={label}>{complex || fromFeedback || draftId ? 'Department' : 'Departments'} <span className="text-red-500">*</span></label>
                                <div className="mt-1">
                                    <PeoplePicker options={departmentOptions} value={departmentIds} onChange={onDepartments}
                                        placeholder={departmentIds.length && (complex || fromFeedback || draftId) ? 'Change department…' : 'Add a department…'} />
                                </div>
                                {multi && (
                                    <p className="mt-1 text-xs text-brand-600">
                                        Each department gets its own copy, free for its members to claim. Drafts keep one department, so these are created directly.
                                    </p>
                                )}
                            </div>
                            {complex ? (
                                <div>
                                    <span className={label}>Schedule</span>
                                    <p className="mt-1 rounded-lg bg-gray-50 px-3 py-2 text-sm text-gray-600">
                                        {span.end
                                            ? <>From {span.start ? formatDateTime(fromLocalInput(span.start)) : 'publishing'} to {formatDateTime(fromLocalInput(span.end))} — follows the subtasks</>
                                            : 'Comes from the subtasks: earliest start to latest deadline.'}
                                    </p>
                                </div>
                            ) : (
                                <div className="grid grid-cols-2 gap-3">
                                    <div>
                                        <label className={label}>Starts</label>
                                        <input type="datetime-local" value={startAt} onChange={(e) => setStartAt(e.target.value)} className={input} />
                                        {!startAt && <p className={`mt-1 text-xs ${repeating ? 'text-amber-600' : 'text-gray-400'}`}>{repeating ? 'Needed: each repeat starts at this time' : 'Empty = active when published'}</p>}
                                    </div>
                                    <div>
                                        <label className={label}>Deadline <span className="text-red-500">*</span></label>
                                        <input type="datetime-local" value={deadline} onChange={(e) => setDeadline(e.target.value)} className={input} />
                                    </div>
                                </div>
                            )}
                            <div>
                                <label className={label}>Priority</label>
                                <select value={priority} onChange={(e) => setPriority(e.target.value as TaskPriority)} className={input}>
                                    <option value="Low">Low</option><option value="Medium">Medium</option><option value="High">High</option>
                                </select>
                            </div>

                            {canRepeat && (
                                <div className={`rounded-xl border px-3.5 py-3 ${repeating ? 'border-brand-200 bg-white' : 'border-gray-200'}`}>
                                    <label className="flex cursor-pointer items-center justify-between gap-3">
                                        <span className="flex items-center gap-2 text-sm font-medium text-gray-800">
                                            <Repeat className={`h-4 w-4 ${repeating ? 'text-brand-600' : 'text-gray-400'}`} /> Repeat this task
                                        </span>
                                        <input type="checkbox" checked={repeating} className="peer sr-only"
                                            onChange={(e) => setRecurrence(e.target.checked
                                                ? (recurrence ?? defaultRecurrence(complex ? subtasks[0]?.startAt : startAt || deadline))
                                                : null)} />
                                        <span aria-hidden className="relative h-5 w-9 rounded-full bg-gray-200 transition after:absolute after:left-0.5 after:top-0.5 after:h-4 after:w-4 after:rounded-full after:bg-white after:shadow after:transition peer-checked:bg-brand-600 peer-checked:after:translate-x-4 peer-focus-visible:ring-2 peer-focus-visible:ring-brand-200" />
                                    </label>
                                    {repeating && (
                                        <div className="mt-3 border-t border-gray-100 pt-3">
                                            <RecurrenceEditor value={recurrence!} onChange={setRecurrence}
                                                dayOfMonth={(complex ? subtasks[0]?.startAt : startAt) ? new Date((complex ? subtasks[0]!.startAt : startAt)).getDate() : undefined} />
                                            <p className="mt-2 text-xs text-gray-500">
                                                {complex ? 'Every repeat copies the subtasks with their people and times of day.' : 'Every repeat keeps these people and times of day.'} The dates above are the first one.
                                            </p>
                                        </div>
                                    )}
                                </div>
                            )}

                            {complex ? (
                                <p className="flex items-start gap-2 rounded-lg bg-gray-50 px-3 py-2.5 text-xs text-gray-600">
                                    <Info className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                                    Each subtask has its own people, dates and review. The task is done when all subtasks are.
                                </p>
                            ) : (
                                <>
                                    {department && (
                                        <div>
                                            <label className={label}>Assignees</label>
                                            <div className="mt-1">
                                                <PeoplePicker options={memberOptions} value={assigneeIds} onChange={setAssigneeIds}
                                                    exclude={reviewerId ? [reviewerId] : []} placeholder="Add an assignee…" />
                                            </div>
                                            {assigneeIds.length === 0 && <p className="mt-1 text-xs text-gray-400">Nobody chosen = anyone in the department can claim it.</p>}
                                        </div>
                                    )}
                                    <div>
                                        <label className={label}>Reviewer</label>
                                        <select value={reviewerId} onChange={(e) => setReviewerId(e.target.value)} className={input}>
                                            <option value="">No review — done when submitted</option>
                                            {reviewerOptions(assigneeIds).map((o) => <option key={o.id} value={o.id}>{o.name}</option>)}
                                        </select>
                                    </div>
                                </>
                            )}
                        </section>

                        {/* Subtasks */}
                        {complex && (
                            <section className="flex flex-col lg:min-h-0">
                                <div className="mb-3 flex shrink-0 items-center justify-between">
                                    <h3 className="text-sm font-semibold text-gray-900">Subtasks ({subtasks.length})</h3>
                                    <button onClick={addSub} className="inline-flex items-center gap-1 rounded-lg border border-gray-300 px-2.5 py-1 text-xs font-medium text-gray-700 hover:bg-gray-50">
                                        <Plus className="h-3.5 w-3.5" /> Add
                                    </button>
                                </div>
                                <div ref={listRef} className="space-y-3 rounded-xl bg-gray-50/70 p-2 lg:min-h-0 lg:flex-1 lg:overflow-y-auto">
                                    {subtasks.map((s, i) => (
                                        <div key={s.key} className="rounded-xl border border-gray-200 bg-white p-3.5">
                                            <div className="flex items-start gap-2">
                                                <span className="mt-2 w-5 shrink-0 text-xs font-semibold tabular-nums text-gray-400">{i + 1}.</span>
                                                <input value={s.title} onChange={(e) => patchSub(s.key, { title: e.target.value })} maxLength={200}
                                                    placeholder="What needs doing?" autoFocus={!s.id && i === subtasks.length - 1 && subtasks.length > 1}
                                                    className="block w-full rounded-lg border border-gray-300 px-3 py-1.5 text-sm font-medium focus:border-brand-400 focus:outline-none focus:ring-2 focus:ring-brand-100" />
                                                <button onClick={() => setSubtasks((l) => l.filter((x) => x.key !== s.key))} title="Remove subtask"
                                                    className="mt-0.5 rounded-lg p-1.5 text-gray-400 hover:bg-red-50 hover:text-red-600">
                                                    <Trash2 className="h-4 w-4" />
                                                </button>
                                            </div>
                                            <div className="mt-2.5 space-y-2 pl-7">
                                                <div className="grid grid-cols-2 gap-2">
                                                    <label className="text-[11px] text-gray-500">Starts
                                                        <input type="datetime-local" value={s.startAt} onChange={(e) => patchSub(s.key, { startAt: e.target.value })}
                                                            className="mt-0.5 block w-full rounded-lg border border-gray-300 px-2 py-1 text-xs focus:border-brand-400 focus:outline-none" />
                                                    </label>
                                                    <label className="text-[11px] text-gray-500">Deadline <span className="text-red-500">*</span>
                                                        <input type="datetime-local" value={s.deadline} onChange={(e) => patchSub(s.key, { deadline: e.target.value })}
                                                            className={`mt-0.5 block w-full rounded-lg border px-2 py-1 text-xs focus:border-brand-400 focus:outline-none ${s.deadline ? 'border-gray-300' : 'border-amber-300'}`} />
                                                    </label>
                                                </div>
                                                {department ? (
                                                    <PeoplePicker options={memberOptions} value={s.assigneeIds} onChange={(ids) => patchSub(s.key, { assigneeIds: ids })}
                                                        exclude={s.reviewerId ? [s.reviewerId] : []} placeholder={s.assigneeIds.length ? 'Add another…' : 'Free to claim — add an assignee…'} />
                                                ) : <p className="text-xs text-gray-400">Choose a department to pick people.</p>}
                                                <div className="flex gap-2">
                                                    <select value={s.reviewerId} onChange={(e) => patchSub(s.key, { reviewerId: e.target.value })}
                                                        className="min-w-0 flex-1 rounded-lg border border-gray-300 px-2.5 py-1.5 text-xs focus:border-brand-400 focus:outline-none">
                                                        <option value="">No review</option>
                                                        {reviewerOptions(s.assigneeIds).map((o) => <option key={o.id} value={o.id}>Review: {o.name}</option>)}
                                                    </select>
                                                    <select value={s.priority} onChange={(e) => patchSub(s.key, { priority: e.target.value as TaskPriority })}
                                                        className="rounded-lg border border-gray-300 px-2.5 py-1.5 text-xs focus:border-brand-400 focus:outline-none">
                                                        <option value="Low">Low</option><option value="Medium">Medium</option><option value="High">High</option>
                                                    </select>
                                                </div>
                                            </div>
                                        </div>
                                    ))}
                                    <button onClick={addSub} className="flex w-full items-center justify-center gap-1.5 rounded-xl border-2 border-dashed border-gray-200 bg-white py-3 text-sm font-medium text-gray-500 hover:border-brand-300 hover:text-brand-700">
                                        <Plus className="h-4 w-4" /> Add {subtasks.length ? 'another ' : ''}subtask
                                    </button>
                                </div>
                            </section>
                        )}
                    </div>
                </div>

                {/* Footer */}
                <div className="flex flex-wrap items-center justify-between gap-3 border-t border-gray-100 px-6 py-4">
                    <p className="flex items-center gap-2 text-xs text-gray-500">
                        <EyeOff className="h-4 w-4" />
                        {missing.length ? `To publish, add ${missing.join(', ')}.` : 'Not visible to employees until published.'}
                    </p>
                    <div className="flex items-center gap-2">
                        {draftId && (
                            <button onClick={() => void removeDraft()} className="rounded-lg px-3 py-2 text-sm font-medium text-red-600 hover:bg-red-50">Delete draft</button>
                        )}
                        {!multi && (
                            <button onClick={() => void close()} disabled={!canDraft}
                                className="rounded-lg border border-gray-300 px-3.5 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50 disabled:opacity-50">
                                Save as draft
                            </button>
                        )}
                        <button onClick={() => void publish()} disabled={missing.length > 0 || publishing}
                            className="inline-flex items-center gap-1.5 rounded-lg bg-brand-gradient px-3.5 py-2 text-sm font-semibold text-white hover:brightness-110 disabled:opacity-50">
                            {publishing ? <Loader2 className="h-4 w-4 animate-spin" /> : multi ? <Check className="h-4 w-4" /> : <Send className="h-4 w-4" />}
                            {publishLabel}
                        </button>
                    </div>
                </div>
            </div>
        </Overlay>
    );
}

function KindCard({ icon: Icon, active, title, text, onClick }: {
    icon: typeof ListTree; active: boolean; title: string; text: string; onClick: () => void;
}) {
    return (
        <button type="button" onClick={onClick} aria-pressed={active}
            className={`rounded-xl border-2 p-4 text-left transition ${active ? 'border-brand-500 bg-brand-50/40' : 'border-gray-200 hover:border-gray-300'}`}>
            <Icon className={`h-6 w-6 ${active ? 'text-brand-600' : 'text-gray-400'}`} />
            <p className="mt-2 text-sm font-semibold text-gray-900">{title}</p>
            <p className="mt-0.5 text-xs text-gray-500">{text}</p>
        </button>
    );
}

function SaveIndicator({ state, multi, canDraft }: { state: SaveState; multi: boolean; canDraft: boolean }) {
    if (multi) return null;
    if (!canDraft && state.kind === 'idle') return <span className="text-xs text-gray-400">Saves once it has a title and a department</span>;
    switch (state.kind) {
        case 'saving': return <span className="inline-flex items-center gap-1 text-xs text-gray-500"><Loader2 className="h-3.5 w-3.5 animate-spin" /> Saving…</span>;
        case 'saved': return <span className="inline-flex items-center gap-1 text-xs text-gray-500"><Check className="h-3.5 w-3.5 text-brand-600" /> Saved {timeAgo(state.at)}</span>;
        case 'error': return <span className="inline-flex items-center gap-1 text-xs text-red-600" title={state.message}><AlertCircle className="h-3.5 w-3.5" /> Not saved</span>;
        default: return null;
    }
}

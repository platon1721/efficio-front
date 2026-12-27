import { useState } from 'react';
import { useMutation } from '@tanstack/react-query';
import { BadgeCheck, Pencil } from 'lucide-react';
import { toast } from 'sonner';
import { feedbackApi } from '../../api/feedback';
import { getApiError } from '../../api/client';
import { timeAgo } from '../../utils/timeAgo';
import { ActionButton } from '../ui';
import type { Feedback } from '../../types/api';

/**
 * The department's official answer, set apart from the comments. Managers write and
 * change it here; for others it only shows once there is one.
 */
export function OfficialResponse({ tenantId, feedback: f, onChanged }: { tenantId: string; feedback: Feedback; onChanged: () => void }) {
    const [editing, setEditing] = useState(false);
    const [text, setText] = useState('');

    const save = useMutation({
        mutationFn: () => feedbackApi.respond(tenantId, f.id, text.trim()),
        onSuccess: () => { toast.success('Response saved'); setEditing(false); onChanged(); },
        onError: (e) => toast.error(getApiError(e).detail ?? 'Failed to save'),
    });

    const start = () => { setText(f.response ?? ''); setEditing(true); };

    if (!editing && !f.response)
        return f.canRespond ? <div><ActionButton icon={BadgeCheck} label="Respond" tone="violet" onClick={start} /></div> : null;

    return (
        <section aria-label="Official response" className="rounded-xl border border-violet-200 bg-violet-50 px-3.5 py-3">
            <div className="flex items-center justify-between gap-2">
                <h3 className="flex items-center gap-1.5 text-sm font-semibold text-violet-900">
                    <BadgeCheck className="h-4 w-4 text-violet-600" /> Official response
                </h3>
                {f.canRespond && !editing && (
                    <button aria-label="Change the response" onClick={start} className="rounded p-1 text-violet-500 hover:bg-violet-100">
                        <Pencil className="h-3.5 w-3.5" />
                    </button>
                )}
            </div>

            {editing ? (
                <div className="mt-2 space-y-2">
                    <textarea
                        aria-label="Response"
                        autoFocus
                        rows={4}
                        maxLength={2000}
                        value={text}
                        onChange={(e) => setText(e.target.value)}
                        onKeyDown={(e) => { if (e.key === 'Escape') { e.stopPropagation(); setEditing(false); } }}
                        placeholder="What will be done, or why not…"
                        className="block w-full rounded-lg border border-violet-200 bg-white px-3 py-2 text-sm focus:border-violet-400 focus:outline-none focus:ring-2 focus:ring-violet-100"
                    />
                    <div className="flex items-center justify-between gap-2">
                        <span className="text-xs text-violet-800/80">The author gets a notification.</span>
                        <div className="flex gap-2">
                            <button onClick={() => setEditing(false)} className="rounded-lg px-2.5 py-1.5 text-xs text-gray-600 hover:bg-violet-100">Cancel</button>
                            <button
                                onClick={() => save.mutate()}
                                disabled={!text.trim() || text.trim() === f.response || save.isPending}
                                className="rounded-lg bg-brand-gradient px-3 py-1.5 text-xs font-medium text-white hover:brightness-110 disabled:opacity-40"
                            >
                                {save.isPending ? 'Saving…' : 'Save response'}
                            </button>
                        </div>
                    </div>
                </div>
            ) : (
                <>
                    <p className="mt-1.5 whitespace-pre-wrap break-words text-sm text-gray-800">{f.response}</p>
                    <p className="mt-1.5 text-xs text-violet-800/80">{f.respondedByName ?? 'Someone'} · {timeAgo(f.respondedAt!)}</p>
                </>
            )}
        </section>
    );
}

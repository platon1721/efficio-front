import { useId, useState } from 'react';
import { useMutation } from '@tanstack/react-query';
import { X } from 'lucide-react';
import { toast } from 'sonner';
import { feedbackApi } from '../../api/feedback';
import { getApiError } from '../../api/client';
import { TagInput } from '../../components/feedbacks/TagInput';
import { Overlay } from '../../components/ui';
import type { Feedback } from '../../types/api';

const input = 'mt-1 block w-full rounded-lg border border-gray-300 px-3 py-2 text-sm shadow-sm focus:border-brand-500 focus:outline-none focus:ring-4 focus:ring-brand-100';

/** The author corrects their feedback, while nobody has reviewed it. */
export function EditFeedbackDialog({ tenantId, feedback, onClose, onSaved }: {
    tenantId: string;
    feedback: Feedback;
    onClose: () => void;
    onSaved: () => void;
}) {
    const id = useId();
    const [title, setTitle] = useState(feedback.title);
    const [body, setBody] = useState(feedback.body);
    const [tags, setTags] = useState(feedback.tags);
    const [typing, setTyping] = useState('');
    const changed = title !== feedback.title || body !== feedback.body || tags.join('\n') !== feedback.tags.join('\n');

    const save = useMutation({
        mutationFn: () => feedbackApi.update(tenantId, feedback.id, { title: title.trim(), body: body.trim(), tags }),
        onSuccess: () => { toast.success('Saved'); onSaved(); },
        onError: (e) => toast.error(getApiError(e).detail ?? 'Failed to save'),
    });

    return (
        <Overlay onDismiss={onClose} dirty={changed || !!typing.trim()}>
            <form
                role="dialog"
                aria-label="Edit feedback"
                className="flex max-h-[90vh] w-full max-w-lg flex-col rounded-lg bg-white shadow-xl"
                onSubmit={(e) => { e.preventDefault(); save.mutate(); }}
            >
                <div className="flex items-center justify-between border-b border-gray-100 px-5 py-4">
                    <h2 className="font-semibold text-gray-900">Edit feedback</h2>
                    <button type="button" aria-label="Close" onClick={onClose} className="rounded p-1 text-gray-400 hover:bg-gray-100">
                        <X className="h-4 w-4" />
                    </button>
                </div>
                <div className="space-y-4 overflow-y-auto p-5">
                    <div>
                        <label htmlFor={`${id}-title`} className="block text-sm font-medium text-gray-700">Title</label>
                        <input id={`${id}-title`} autoFocus maxLength={200} value={title} onChange={(e) => setTitle(e.target.value)} className={input} />
                    </div>
                    <div>
                        <label htmlFor={`${id}-body`} className="block text-sm font-medium text-gray-700">Description</label>
                        <textarea id={`${id}-body`} rows={5} maxLength={4000} value={body} onChange={(e) => setBody(e.target.value)} className={input} />
                    </div>
                    <TagInput tags={tags} onChange={setTags} onTyping={setTyping} />
                </div>
                <div className="flex justify-end gap-2 border-t border-gray-100 px-5 py-4">
                    <button type="button" onClick={onClose} className="rounded-lg border border-gray-300 px-3 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50">Cancel</button>
                    <button type="submit" disabled={!title.trim() || !body.trim() || !changed || save.isPending} className="rounded-lg bg-brand-gradient px-3 py-2 text-sm font-medium text-white hover:brightness-110 disabled:opacity-50">
                        {save.isPending ? 'Saving...' : 'Save'}
                    </button>
                </div>
            </form>
        </Overlay>
    );
}

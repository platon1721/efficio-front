import { useId, useState, type ReactNode } from 'react';
import { X } from 'lucide-react';
import { toast } from 'sonner';
import { getApiError } from '../../api/client';
import { Overlay } from './Overlay';

const input = 'mt-1 block w-full rounded-lg border border-gray-300 px-3 py-2 text-sm shadow-sm focus:border-brand-500 focus:outline-none focus:ring-4 focus:ring-brand-100';

/**
 * Edits something that has a name and a description. Extra fields go in as
 * children; their state lives with the caller, who says if they changed.
 */
export function EditDialog({
    title, name: initialName, description, extraDirty = false, onSave, onClose, children,
}: {
    title: string;
    name: string;
    /** The API sends null when there is none. */
    description?: string | null;
    extraDirty?: boolean;
    /** Closes when it succeeds; the API's message is shown when it fails. */
    onSave: (values: { name: string; description?: string }) => Promise<unknown>;
    onClose: () => void;
    children?: ReactNode;
}) {
    const id = useId();
    const initialDescription = description ?? '';
    const [name, setName] = useState(initialName);
    const [text, setText] = useState(initialDescription);
    const [saving, setSaving] = useState(false);
    const dirty = extraDirty || name !== initialName || text !== initialDescription;

    const save = async () => {
        setSaving(true);
        try {
            await onSave({ name: name.trim(), description: text.trim() || undefined });
            toast.success('Saved');
            onClose();
        } catch (error) {
            toast.error(getApiError(error).detail ?? 'Failed to save');
            setSaving(false);
        }
    };

    return (
        <Overlay onDismiss={onClose} dirty={dirty}>
            <form
                role="dialog"
                aria-label={title}
                className="w-full max-w-md rounded-lg bg-white shadow-xl"
                onSubmit={(e) => { e.preventDefault(); void save(); }}
            >
                <div className="flex items-center justify-between border-b border-gray-100 px-5 py-4">
                    <h2 className="font-semibold text-gray-900">{title}</h2>
                    <button type="button" aria-label="Close" onClick={onClose} className="rounded p-1 text-gray-400 hover:bg-gray-100">
                        <X className="h-4 w-4" />
                    </button>
                </div>
                <div className="space-y-4 p-5">
                    <div>
                        <label htmlFor={`${id}-name`} className="block text-sm font-medium text-gray-700">Name</label>
                        <input id={`${id}-name`} autoFocus maxLength={128} value={name} onChange={(e) => setName(e.target.value)} className={input} />
                    </div>
                    <div>
                        <label htmlFor={`${id}-description`} className="block text-sm font-medium text-gray-700">Description</label>
                        <input id={`${id}-description`} maxLength={500} value={text} onChange={(e) => setText(e.target.value)} className={input} />
                    </div>
                    {children}
                </div>
                <div className="flex justify-end gap-2 border-t border-gray-100 px-5 py-4">
                    <button type="button" onClick={onClose} className="rounded-lg border border-gray-300 px-3 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50">Cancel</button>
                    <button type="submit" disabled={!name.trim() || !dirty || saving} className="rounded-lg bg-brand-gradient px-3 py-2 text-sm font-medium text-white hover:brightness-110 disabled:opacity-50">
                        {saving ? 'Saving...' : 'Save'}
                    </button>
                </div>
            </form>
        </Overlay>
    );
}

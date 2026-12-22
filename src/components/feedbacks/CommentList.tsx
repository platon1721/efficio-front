import { useState, useRef, useEffect } from 'react';
import { Send, MoreHorizontal, Pencil, Trash2, Check, X } from 'lucide-react';
import type { Comment } from '../../types/api';

function timeAgoSafe(iso: string): string {
    const d = new Date(iso);
    const diff = Date.now() - d.getTime();
    const mins = Math.floor(diff / 60000);
    if (mins < 1) return 'just now';
    if (mins < 60) return `${mins}m ago`;
    const hrs = Math.floor(mins / 60);
    if (hrs < 24) return `${hrs}h ago`;
    const days = Math.floor(hrs / 24);
    return `${days}d ago`;
}

/**
 * Reusable comment thread + composer. Scrolls to the newest comment. Each
 * comment the current user authored gets a "…" menu to edit or delete it.
 */
export function CommentList({
                                comments,
                                currentUserId,
                                onAdd,
                                onEdit,
                                onDelete,
                                isAdding,
                                timeAgo = timeAgoSafe,
                            }: {
    comments: Comment[];
    currentUserId?: string;
    onAdd: (body: string) => void;
    onEdit?: (commentId: string, body: string) => void;
    onDelete?: (commentId: string) => void;
    isAdding?: boolean;
    timeAgo?: (iso: string) => string;
}) {
    const [text, setText] = useState('');
    const [menuFor, setMenuFor] = useState<string | null>(null);
    const [editingId, setEditingId] = useState<string | null>(null);
    const [editText, setEditText] = useState('');
    const bottomRef = useRef<HTMLDivElement>(null);

    useEffect(() => {
        bottomRef.current?.scrollIntoView({ block: 'nearest' });
    }, [comments.length]);

    // Close the "…" menu on any outside click.
    useEffect(() => {
        const close = () => setMenuFor(null);
        if (menuFor) document.addEventListener('click', close);
        return () => document.removeEventListener('click', close);
    }, [menuFor]);

    const submit = () => {
        const body = text.trim();
        if (!body) return;
        onAdd(body);
        setText('');
    };

    const startEdit = (c: Comment) => {
        setEditingId(c.id);
        setEditText(c.body);
        setMenuFor(null);
    };

    const saveEdit = (id: string) => {
        const body = editText.trim();
        if (body && onEdit) onEdit(id, body);
        setEditingId(null);
        setEditText('');
    };

    return (
        <div>
            <div className="max-h-96 space-y-4 overflow-y-auto pr-1">
                {comments.map((c) => {
                    const mine = !!currentUserId && c.authorId === currentUserId;
                    const isEditing = editingId === c.id;
                    return (
                        <div key={c.id} className="flex gap-2.5">
                            <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-gray-100 text-xs font-medium text-gray-600">
                                {c.authorName?.charAt(0) ?? '?'}
                            </div>
                            <div className="flex-1">
                                <div className="flex items-center justify-between">
                                    <div className="flex items-baseline gap-2">
                                        <span className="text-sm font-semibold text-gray-900">{c.authorName ?? 'Unknown'}</span>
                                        <span className="text-xs text-gray-400">{timeAgo(c.createdAt)}</span>
                                    </div>

                                    {mine && !isEditing && (onEdit || onDelete) && (
                                        <div className="relative">
                                            <button
                                                onClick={(e) => { e.stopPropagation(); setMenuFor(menuFor === c.id ? null : c.id); }}
                                                className="rounded p-1 text-gray-400 hover:bg-gray-100 hover:text-gray-600"
                                            >
                                                <MoreHorizontal className="h-4 w-4" />
                                            </button>
                                            {menuFor === c.id && (
                                                <div className="absolute right-0 top-7 z-10 w-32 overflow-hidden rounded-lg border border-gray-200 bg-white py-1 shadow-lg">
                                                    {onEdit && (
                                                        <button
                                                            onClick={(e) => { e.stopPropagation(); startEdit(c); }}
                                                            className="flex w-full items-center gap-2 px-3 py-1.5 text-left text-sm text-gray-700 hover:bg-gray-50"
                                                        >
                                                            <Pencil className="h-3.5 w-3.5" /> Edit
                                                        </button>
                                                    )}
                                                    {onDelete && (
                                                        <button
                                                            onClick={(e) => {
                                                                e.stopPropagation();
                                                                setMenuFor(null);
                                                                if (confirm('Delete this comment?')) onDelete(c.id);
                                                            }}
                                                            className="flex w-full items-center gap-2 px-3 py-1.5 text-left text-sm text-red-600 hover:bg-red-50"
                                                        >
                                                            <Trash2 className="h-3.5 w-3.5" /> Delete
                                                        </button>
                                                    )}
                                                </div>
                                            )}
                                        </div>
                                    )}
                                </div>

                                {isEditing ? (
                                    <div className="mt-1 flex gap-2">
                                        <input
                                            value={editText}
                                            onChange={(e) => setEditText(e.target.value)}
                                            onKeyDown={(e) => {
                                                if (e.key === 'Enter') { e.preventDefault(); saveEdit(c.id); }
                                                if (e.key === 'Escape') { setEditingId(null); }
                                            }}
                                            autoFocus
                                            className="flex-1 rounded-md border border-gray-300 px-2 py-1 text-sm focus:border-emerald-500 focus:outline-none focus:ring-1 focus:ring-emerald-500"
                                        />
                                        <button onClick={() => saveEdit(c.id)} className="rounded-md bg-emerald-600 p-1.5 text-white hover:bg-emerald-700">
                                            <Check className="h-4 w-4" />
                                        </button>
                                        <button onClick={() => setEditingId(null)} className="rounded-md border border-gray-300 p-1.5 text-gray-500 hover:bg-gray-50">
                                            <X className="h-4 w-4" />
                                        </button>
                                    </div>
                                ) : (
                                    <p className="mt-0.5 whitespace-pre-wrap text-sm text-gray-600">{c.body}</p>
                                )}
                            </div>
                        </div>
                    );
                })}
                {comments.length === 0 && <p className="text-sm text-gray-400">No comments yet.</p>}
                <div ref={bottomRef} />
            </div>

            <div className="mt-3 flex gap-2">
                <input
                    value={text}
                    onChange={(e) => setText(e.target.value)}
                    onKeyDown={(e) => {
                        if (e.key === 'Enter' && text.trim()) { e.preventDefault(); submit(); }
                    }}
                    placeholder="Add a comment…"
                    className="flex-1 rounded-md border border-gray-300 px-3 py-2 text-sm focus:border-emerald-500 focus:outline-none focus:ring-1 focus:ring-emerald-500"
                />
                <button
                    onClick={submit}
                    disabled={!text.trim() || isAdding}
                    className="rounded-md bg-emerald-600 px-3 py-2 text-white hover:bg-emerald-700 disabled:opacity-50"
                >
                    <Send className="h-4 w-4" />
                </button>
            </div>
        </div>
    );
}
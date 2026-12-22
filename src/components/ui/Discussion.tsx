import { useEffect, useState } from 'react';
import { Send, MoreHorizontal, Pencil, Trash2, Check, X, Reply, HelpCircle, CheckCircle2, Lock } from 'lucide-react';
import { Avatar } from './Avatar';

/** One comment as the discussion shows it; works for any module's comments. */
export interface DiscussionComment {
    id: string;
    body: string;
    authorId: string;
    authorName?: string;
    createdAt: string;
    editedAt?: string;
    isQuestion?: boolean;
    isAnswered?: boolean;
    /** From the server when it decides; otherwise the author may change their own. */
    canEdit?: boolean;
    canDelete?: boolean;
    replies?: DiscussionComment[];
}

export interface DiscussionProps {
    comments: DiscussionComment[];
    currentUserId?: string;
    timeAgo: (iso: string) => string;
    onAdd: (body: string, opts: { isQuestion: boolean; parentId?: string }) => void;
    onEdit?: (id: string, body: string) => void;
    onDelete?: (id: string) => void;
    busy?: boolean;
    /** Show "Reply" and nest replies under their comment. */
    allowReplies?: boolean;
    /** Show the "Ask the owner" switch on the composer. */
    questionLabel?: string;
    emptyText?: string;
}

/**
 * A module's discussion: comments with one level of replies, optional questions
 * to the owner, and edit/delete of your own comment while the server allows it.
 */
export function Discussion({
    comments, currentUserId, timeAgo, onAdd, onEdit, onDelete, busy,
    allowReplies = false, questionLabel, emptyText = 'No comments yet. Start the conversation.',
}: DiscussionProps) {
    const [replyTo, setReplyTo] = useState<string | null>(null);

    return (
        <div className="space-y-4">
            {comments.length === 0 && <p className="text-sm text-gray-400">{emptyText}</p>}
            {comments.map((c) => (
                <div key={c.id}>
                    <CommentItem
                        c={c} currentUserId={currentUserId} timeAgo={timeAgo} onEdit={onEdit} onDelete={onDelete}
                        onReply={allowReplies ? () => setReplyTo(replyTo === c.id ? null : c.id) : undefined}
                    />
                    {allowReplies && ((c.replies?.length ?? 0) > 0 || replyTo === c.id) && (
                        <div className="ml-4 mt-3 space-y-3 border-l-2 border-gray-100 pl-4">
                            {c.replies?.map((r) => (
                                <CommentItem
                                    key={r.id} c={r} small currentUserId={currentUserId} timeAgo={timeAgo}
                                    onEdit={onEdit} onDelete={onDelete} onReply={() => setReplyTo(c.id)}
                                />
                            ))}
                            {replyTo === c.id && (
                                <Composer
                                    autoFocus
                                    placeholder={`Reply to ${c.authorName ?? 'this comment'}…`}
                                    busy={busy}
                                    onCancel={() => setReplyTo(null)}
                                    onSend={(body) => { onAdd(body, { isQuestion: false, parentId: c.id }); setReplyTo(null); }}
                                />
                            )}
                        </div>
                    )}
                </div>
            ))}

            <Composer
                placeholder="Write a comment…"
                busy={busy}
                questionLabel={questionLabel}
                onSend={(body, isQuestion) => onAdd(body, { isQuestion })}
            />
        </div>
    );
}

function CommentItem({
    c, small, currentUserId, timeAgo, onEdit, onDelete, onReply,
}: {
    c: DiscussionComment;
    small?: boolean;
    currentUserId?: string;
    timeAgo: (iso: string) => string;
    onEdit?: (id: string, body: string) => void;
    onDelete?: (id: string) => void;
    onReply?: () => void;
}) {
    const [menu, setMenu] = useState(false);
    const [editing, setEditing] = useState(false);
    const [text, setText] = useState(c.body);
    const mine = !!currentUserId && c.authorId === currentUserId;
    const canEdit = !!onEdit && (c.canEdit ?? mine);
    const canDelete = !!onDelete && (c.canDelete ?? mine);
    const locked = mine && !canEdit && !canDelete && (c.replies?.length ?? 0) > 0;

    useEffect(() => {
        if (!menu) return;
        const close = () => setMenu(false);
        document.addEventListener('click', close);
        return () => document.removeEventListener('click', close);
    }, [menu]);

    const save = () => {
        const body = text.trim();
        if (body && body !== c.body) onEdit?.(c.id, body);
        setEditing(false);
    };

    return (
        <div className="flex gap-2.5">
            <Avatar person={{ id: c.authorId, name: c.authorName }} size={small ? 'sm' : 'md'} />
            <div className="min-w-0 flex-1">
                <div className="flex items-center justify-between gap-2">
                    <div className="flex min-w-0 flex-wrap items-baseline gap-x-2">
                        <span className="text-sm font-semibold text-gray-900">{c.authorName ?? 'Unknown'}</span>
                        <span className="text-xs text-gray-400">{timeAgo(c.createdAt)}{c.editedAt ? ' · edited' : ''}</span>
                        {c.isQuestion && (c.isAnswered ? (
                            <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2 py-0.5 text-[11px] font-medium text-emerald-700">
                                <CheckCircle2 className="h-3 w-3" /> Answered
                            </span>
                        ) : (
                            <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 px-2 py-0.5 text-[11px] font-medium text-amber-700">
                                <HelpCircle className="h-3 w-3" /> Question
                            </span>
                        ))}
                    </div>
                    {(canEdit || canDelete) && !editing && (
                        <div className="relative">
                            <button
                                aria-label="Comment actions"
                                onClick={(e) => { e.stopPropagation(); setMenu(!menu); }}
                                className="rounded p-1 text-gray-400 hover:bg-gray-100 hover:text-gray-600"
                            >
                                <MoreHorizontal className="h-4 w-4" />
                            </button>
                            {menu && (
                                <div className="absolute right-0 top-7 z-10 w-32 overflow-hidden rounded-lg border border-gray-200 bg-white py-1 shadow-lg">
                                    {canEdit && (
                                        <button onClick={() => { setText(c.body); setEditing(true); }} className="flex w-full items-center gap-2 px-3 py-1.5 text-left text-sm text-gray-700 hover:bg-gray-50">
                                            <Pencil className="h-3.5 w-3.5" /> Edit
                                        </button>
                                    )}
                                    {canDelete && (
                                        <button onClick={() => { if (confirm('Delete this comment?')) onDelete?.(c.id); }} className="flex w-full items-center gap-2 px-3 py-1.5 text-left text-sm text-red-600 hover:bg-red-50">
                                            <Trash2 className="h-3.5 w-3.5" /> Delete
                                        </button>
                                    )}
                                </div>
                            )}
                        </div>
                    )}
                </div>

                {editing ? (
                    <div className="mt-1.5 space-y-2">
                        <textarea
                            value={text}
                            onChange={(e) => setText(e.target.value)}
                            onKeyDown={(e) => {
                                if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); save(); }
                                if (e.key === 'Escape') { e.stopPropagation(); setEditing(false); }
                            }}
                            rows={2}
                            maxLength={2000}
                            autoFocus
                            className="block w-full rounded-lg border border-gray-300 px-3 py-2 text-sm focus:border-emerald-400 focus:outline-none focus:ring-2 focus:ring-emerald-100"
                        />
                        <div className="flex gap-2">
                            <button onClick={save} disabled={!text.trim()} className="inline-flex items-center gap-1 rounded-lg bg-emerald-600 px-2.5 py-1 text-xs font-medium text-white hover:bg-emerald-700 disabled:opacity-50">
                                <Check className="h-3.5 w-3.5" /> Save
                            </button>
                            <button onClick={() => setEditing(false)} className="inline-flex items-center gap-1 rounded-lg border border-gray-300 px-2.5 py-1 text-xs text-gray-600 hover:bg-gray-50">
                                <X className="h-3.5 w-3.5" /> Cancel
                            </button>
                        </div>
                    </div>
                ) : (
                    <p className="mt-0.5 whitespace-pre-wrap break-words text-sm text-gray-700">{c.body}</p>
                )}

                {!editing && (onReply || locked) && (
                    <div className="mt-1 flex items-center gap-3 text-xs">
                        {onReply && (
                            <button onClick={onReply} className="inline-flex items-center gap-1 font-medium text-gray-500 hover:text-emerald-700">
                                <Reply className="h-3.5 w-3.5" /> Reply
                            </button>
                        )}
                        {locked && (
                            <span className="inline-flex items-center gap-1 text-gray-400" title="Comments can't be changed after someone replies">
                                <Lock className="h-3 w-3" /> Locked after reply
                            </span>
                        )}
                    </div>
                )}
            </div>
        </div>
    );
}

/** Text box with a send button; Enter sends, Shift+Enter makes a new line. */
function Composer({
    placeholder, busy, onSend, onCancel, questionLabel, autoFocus,
}: {
    placeholder: string;
    busy?: boolean;
    onSend: (body: string, isQuestion: boolean) => void;
    onCancel?: () => void;
    questionLabel?: string;
    autoFocus?: boolean;
}) {
    const [text, setText] = useState('');
    const [question, setQuestion] = useState(false);
    const send = () => {
        const body = text.trim();
        if (!body || busy) return;
        onSend(body, question);
        setText('');
        setQuestion(false);
    };

    return (
        <div className={`rounded-xl border bg-white transition focus-within:ring-2 ${question ? 'border-amber-300 focus-within:ring-amber-100' : 'border-gray-200 focus-within:border-emerald-400 focus-within:ring-emerald-100'}`}>
            <textarea
                value={text}
                onChange={(e) => setText(e.target.value)}
                onKeyDown={(e) => {
                    if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); send(); }
                    if (e.key === 'Escape' && onCancel) { e.stopPropagation(); onCancel(); }
                }}
                rows={2}
                maxLength={2000}
                autoFocus={autoFocus}
                placeholder={question ? 'What do you need to know?' : placeholder}
                className="block w-full resize-none rounded-t-xl border-0 bg-transparent px-3 py-2.5 text-sm focus:outline-none"
            />
            <div className="flex items-center justify-between gap-2 px-2 pb-2">
                <div>
                    {questionLabel && (
                        <button
                            type="button"
                            onClick={() => setQuestion(!question)}
                            aria-pressed={question}
                            className={`inline-flex items-center gap-1.5 rounded-lg px-2 py-1 text-xs font-medium transition ${question ? 'bg-amber-50 text-amber-800' : 'text-gray-500 hover:bg-gray-50'}`}
                        >
                            <HelpCircle className="h-3.5 w-3.5" /> {questionLabel}
                        </button>
                    )}
                </div>
                <div className="flex gap-1.5">
                    {onCancel && (
                        <button onClick={onCancel} className="rounded-lg px-2.5 py-1.5 text-xs text-gray-500 hover:bg-gray-50">Cancel</button>
                    )}
                    <button
                        onClick={send}
                        disabled={!text.trim() || busy}
                        aria-label="Send"
                        className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-medium text-white hover:bg-emerald-700 disabled:opacity-40"
                    >
                        <Send className="h-3.5 w-3.5" /> {question ? 'Ask' : 'Send'}
                    </button>
                </div>
            </div>
        </div>
    );
}

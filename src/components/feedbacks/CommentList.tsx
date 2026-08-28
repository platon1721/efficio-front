import { useState, useRef, useEffect } from 'react';
import { Send } from 'lucide-react';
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
 * Reusable comment thread + composer. Not tied to feedback — give it any
 * Comment[] and an onAdd handler and it works for announcements, tasks, etc.
 * Scrolls to the newest comment when the list loads or grows, like a chat.
 */
export function CommentList({
                                comments,
                                onAdd,
                                isAdding,
                                timeAgo = timeAgoSafe,
                            }: {
    comments: Comment[];
    onAdd: (body: string) => void;
    isAdding?: boolean;
    timeAgo?: (iso: string) => string;
}) {
    const [text, setText] = useState('');
    const bottomRef = useRef<HTMLDivElement>(null);

    // Jump to the latest comment on load and whenever a new one arrives.
    useEffect(() => {
        bottomRef.current?.scrollIntoView({ block: 'nearest' });
    }, [comments.length]);

    const submit = () => {
        const body = text.trim();
        if (!body) return;
        onAdd(body);
        setText('');
    };

    return (
        <div>
            <div className="max-h-80 space-y-3 overflow-y-auto pr-1">
                {comments.map((c) => (
                    <div key={c.id} className="flex gap-2.5">
                        <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-gray-100 text-xs font-medium text-gray-600">
                            {c.authorName?.charAt(0) ?? '?'}
                        </div>
                        <div className="flex-1">
                            <div className="flex items-baseline gap-2">
                                <span className="text-sm font-medium text-gray-900">{c.authorName ?? 'Unknown'}</span>
                                <span className="text-xs text-gray-400">{timeAgo(c.createdAt)}</span>
                            </div>
                            <p className="mt-0.5 whitespace-pre-wrap text-sm text-gray-600">{c.body}</p>
                        </div>
                    </div>
                ))}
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
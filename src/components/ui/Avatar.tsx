const palette = [
    'bg-indigo-100 text-indigo-700', 'bg-emerald-100 text-emerald-700', 'bg-amber-100 text-amber-800',
    'bg-sky-100 text-sky-700', 'bg-rose-100 text-rose-700', 'bg-violet-100 text-violet-700', 'bg-teal-100 text-teal-700',
];

/** Stable colour per person, so the same person looks the same everywhere. */
function colourFor(seed: string): string {
    let h = 0;
    for (let i = 0; i < seed.length; i++) h = (h * 31 + seed.charCodeAt(i)) | 0;
    return palette[Math.abs(h) % palette.length];
}

export function initials(name?: string): string {
    if (!name) return '?';
    const parts = name.trim().split(/\s+/);
    return ((parts[0]?.[0] ?? '') + (parts.length > 1 ? parts[parts.length - 1][0] : '')).toUpperCase() || '?';
}

export interface AvatarPerson {
    /** Anything stable: a user id, or the name when there is no id. */
    id: string;
    name?: string;
}

export function Avatar({ person, size = 'sm' }: { person: AvatarPerson; size?: 'sm' | 'md' }) {
    const dim = size === 'sm' ? 'h-6 w-6 text-[10px]' : 'h-8 w-8 text-xs';
    return (
        <span title={person.name} className={`inline-flex shrink-0 items-center justify-center rounded-full font-semibold ring-2 ring-white ${dim} ${colourFor(person.id)}`}>
            {initials(person.name)}
        </span>
    );
}

/** Overlapping avatars, at most `max`, then "+n". */
export function AvatarStack({ people, max = 3 }: { people: AvatarPerson[]; max?: number }) {
    const shown = people.slice(0, max);
    const rest = people.length - shown.length;
    return (
        <span className="flex shrink-0 -space-x-1.5">
            {shown.map((p) => <Avatar key={p.id} person={p} />)}
            {rest > 0 && (
                <span className="inline-flex h-6 w-6 items-center justify-center rounded-full bg-gray-100 text-[10px] font-semibold text-gray-600 ring-2 ring-white">
                    +{rest}
                </span>
            )}
        </span>
    );
}

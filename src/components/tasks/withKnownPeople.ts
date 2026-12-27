import type { PersonOption } from './PeoplePicker';

/** Options plus the people already on the task, who may have left the list since. */
export function withKnownPeople(options: PersonOption[], people: { userId: string; name?: string }[]): PersonOption[] {
    const missing = people.filter((p) => !options.some((o) => o.id === p.userId));
    return [...options, ...missing.map((p) => ({ id: p.userId, name: p.name ?? 'Unknown' }))];
}

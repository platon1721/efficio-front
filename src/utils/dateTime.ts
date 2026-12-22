/** "2026-10-22T14:30" for a <input type="datetime-local">, in the browser's time zone. */
export function toLocalInput(iso?: string | null): string {
    if (!iso) return '';
    const d = new Date(iso);
    const pad = (n: number) => String(n).padStart(2, '0');
    return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

/** Local datetime-local value → ISO string in UTC (undefined when empty). */
export function fromLocalInput(value: string): string | undefined {
    return value ? new Date(value).toISOString() : undefined;
}

/** "Oct 22, 14:30" (time left out at midnight). */
export function formatDateTime(iso?: string | null): string {
    if (!iso) return '—';
    const d = new Date(iso);
    const date = d.toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
    const midnight = d.getHours() === 0 && d.getMinutes() === 0;
    return midnight ? date : `${date}, ${d.toLocaleTimeString(undefined, { hour: '2-digit', minute: '2-digit' })}`;
}

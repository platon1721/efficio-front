/** A tenant is in use or suspended. */
export function TenantStatusBadge({ status }: { status: string }) {
    const active = status === 'Active';
    return (
        <span className={`inline-flex rounded-full px-2 py-0.5 text-xs font-medium ${active ? 'bg-green-50 text-green-700' : 'bg-amber-50 text-amber-700'}`}>
            {active ? 'Active' : 'Suspended'}
        </span>
    );
}

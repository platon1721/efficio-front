import type { ReactNode } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Mail, Check, X } from 'lucide-react';
import { toast } from 'sonner';
import { myApi } from '../../api/my';
import { getApiError } from '../../api/client';

/**
 * Shows the current user's pending tenant invitations with accept/decline.
 * - On the dashboard: omit emptyState → renders nothing when there are none.
 * - On the invitations page: pass emptyState → shows it when there are none.
 */
export function PendingInvitations({ emptyState }: { emptyState?: ReactNode }) {
    const queryClient = useQueryClient();

    const { data: invitations, isLoading } = useQuery({
        queryKey: ['my-invitations'],
        queryFn: myApi.getInvitations,
    });

    const accept = useMutation({
        mutationFn: (tenantId: string) => myApi.acceptInvitation(tenantId),
        onSuccess: () => {
            toast.success('Invitation accepted');
            queryClient.invalidateQueries({ queryKey: ['my-invitations'] });
            queryClient.invalidateQueries({ queryKey: ['my-context'] }); // new tenant appears
            queryClient.invalidateQueries({ queryKey: ['notifications'] });
            queryClient.invalidateQueries({ queryKey: ['notifications-unread-count'] });
        },
        onError: (error) => toast.error(getApiError(error).detail ?? 'Failed'),
    });

    const decline = useMutation({
        mutationFn: (tenantId: string) => myApi.declineInvitation(tenantId),
        onSuccess: () => {
            toast.success('Invitation declined');
            queryClient.invalidateQueries({ queryKey: ['my-invitations'] });
            queryClient.invalidateQueries({ queryKey: ['notifications'] });
            queryClient.invalidateQueries({ queryKey: ['notifications-unread-count'] });
        },
        onError: (error) => toast.error(getApiError(error).detail ?? 'Failed'),
    });

    if (isLoading) return null;

    if (!invitations || invitations.length === 0) {
        return emptyState ? <>{emptyState}</> : null;
    }

    return (
        <div className="space-y-2">
            {invitations.map((inv) => (
                <div
                    key={inv.tenantId}
                    className="flex items-center gap-3 rounded-lg border border-blue-200 bg-blue-50 p-4"
                >
                    <div className="flex h-9 w-9 items-center justify-center rounded-full bg-blue-100">
                        <Mail className="h-4 w-4 text-blue-600" />
                    </div>
                    <div className="flex-1">
                        <p className="text-sm text-gray-900">
                            You've been invited to join <span className="font-semibold">{inv.tenantName}</span>
                        </p>
                    </div>
                    <button
                        onClick={() => accept.mutate(inv.tenantId)}
                        disabled={accept.isPending || decline.isPending}
                        className="inline-flex items-center gap-1 rounded-md bg-blue-600 px-3 py-1.5 text-sm font-medium text-white hover:bg-blue-700 disabled:opacity-50"
                    >
                        <Check className="h-4 w-4" />
                        Accept
                    </button>
                    <button
                        onClick={() => decline.mutate(inv.tenantId)}
                        disabled={accept.isPending || decline.isPending}
                        className="inline-flex items-center gap-1 rounded-md border border-gray-300 bg-white px-3 py-1.5 text-sm font-medium text-gray-700 hover:bg-gray-50 disabled:opacity-50"
                    >
                        <X className="h-4 w-4" />
                        Decline
                    </button>
                </div>
            ))}
        </div>
    );
}
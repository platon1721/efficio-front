import type { ReactNode } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Mail, Check, X, User, Clock } from 'lucide-react';
import { toast } from 'sonner';
import { myApi } from '../../api/my';
import { getApiError } from '../../api/client';
import { timeAgo } from '../../utils/timeAgo';

/**
 * Pending tenant invitations with accept/decline, styled as rich cards
 * showing who invited you and when.
 * - Dashboard: omit emptyState → renders nothing when there are none.
 * - Invitations page: pass emptyState → shows it when there are none.
 */
export function PendingInvitations({ emptyState }: { emptyState?: ReactNode }) {
    const queryClient = useQueryClient();

    const { data: invitations, isLoading } = useQuery({
        queryKey: ['my-invitations'],
        queryFn: myApi.getInvitations,
    });

    const invalidate = () => {
        queryClient.invalidateQueries({ queryKey: ['my-invitations'] });
        queryClient.invalidateQueries({ queryKey: ['my-context'] });
        queryClient.invalidateQueries({ queryKey: ['notifications'] });
        queryClient.invalidateQueries({ queryKey: ['notifications-unread-count'] });
    };

    const accept = useMutation({
        mutationFn: (tenantId: string) => myApi.acceptInvitation(tenantId),
        onSuccess: () => { toast.success('Invitation accepted'); invalidate(); },
        onError: (error) => toast.error(getApiError(error).detail ?? 'Failed'),
    });

    const decline = useMutation({
        mutationFn: (tenantId: string) => myApi.declineInvitation(tenantId),
        onSuccess: () => { toast.success('Invitation declined'); invalidate(); },
        onError: (error) => toast.error(getApiError(error).detail ?? 'Failed'),
    });

    if (isLoading) return null;

    if (!invitations || invitations.length === 0) {
        return emptyState ? <>{emptyState}</> : null;
    }

    const busy = accept.isPending || decline.isPending;

    return (
        <div className="space-y-3">
            {invitations.map((inv) => (
                <div
                    key={inv.tenantId}
                    className="flex items-center gap-5 rounded-xl border border-gray-200 bg-white p-5 shadow-sm"
                >
                    {/* Icon */}
                    <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-xl bg-brand-50">
                        <Mail className="h-6 w-6 text-brand-600" />
                    </div>

                    {/* Text */}
                    <div className="min-w-0 flex-1">
            <span className="text-xs font-semibold uppercase tracking-wide text-brand-600">
              Workspace invitation
            </span>
                        <p className="mt-0.5 text-base text-gray-900">
                            You've been invited to join{' '}
                            <span className="font-bold text-brand-600">{inv.tenantName}</span>
                        </p>
                        <div className="mt-1.5 flex items-center gap-4 text-xs text-gray-500">
                            {inv.invitedByName && (
                                <span className="inline-flex items-center gap-1">
                  <User className="h-3.5 w-3.5" />
                  Invited by <span className="font-medium text-gray-700">{inv.invitedByName}</span>
                </span>
                            )}
                            <span className="inline-flex items-center gap-1">
                <Clock className="h-3.5 w-3.5" />
                                {timeAgo(inv.invitedAt)}
              </span>
                        </div>
                    </div>

                    {/* Divider */}
                    <div className="h-12 w-px shrink-0 bg-gray-200" />

                    {/* Actions */}
                    <div className="flex shrink-0 items-center gap-2">
                        <button
                            onClick={() => accept.mutate(inv.tenantId)}
                            disabled={busy}
                            className="inline-flex items-center gap-1.5 rounded-lg bg-brand-gradient px-4 py-2.5 text-sm font-semibold text-white hover:brightness-110 disabled:opacity-50"
                        >
                            <Check className="h-4 w-4" />
                            Accept
                        </button>
                        <button
                            onClick={() => decline.mutate(inv.tenantId)}
                            disabled={busy}
                            className="inline-flex items-center gap-1.5 rounded-lg border border-gray-300 bg-white px-4 py-2.5 text-sm font-semibold text-gray-700 hover:bg-gray-50 disabled:opacity-50"
                        >
                            <X className="h-4 w-4" />
                            Decline
                        </button>
                    </div>
                </div>
            ))}
        </div>
    );
}
import { Overlay } from '../../components/ui';
import { useState } from 'react';
import { useMutation } from '@tanstack/react-query';
import { Search, UserPlus, X, Check } from 'lucide-react';
import { toast } from 'sonner';
import { usersApi } from '../../api/users';
import { membersApi } from '../../api/members';
import { getApiError } from '../../api/client';
import type { UserLookup } from '../../types/api';

/**
 * Two-step invite: look up a user by their exact email, confirm it's the
 * right person, then send the invitation. No browse search — you must know
 * the email (privacy).
 */
export function InviteUserModal({
                                    tenantId,
                                    onClose,
                                    onInvited,
                                }: {
    tenantId: string;
    onClose: () => void;
    onInvited: () => void;
}) {
    const [email, setEmail] = useState('');
    const [found, setFound] = useState<UserLookup | null>(null);

    const lookup = useMutation({
        mutationFn: () => usersApi.lookupByEmail(tenantId, email.trim()),
        onSuccess: (user) => setFound(user),
        onError: (error) => {
            setFound(null);
            toast.error(getApiError(error).detail ?? 'No user found with that email');
        },
    });

    const invite = useMutation({
        mutationFn: () => membersApi.inviteByEmail(tenantId, email.trim()),
        onSuccess: () => {
            toast.success('Invitation sent');
            onInvited();
        },
        onError: (error) => toast.error(getApiError(error).detail ?? 'Failed to invite'),
    });

    const displayName = found
        ? [found.firstName, found.lastName].filter(Boolean).join(' ')
        : '';

    return (
        <Overlay onDismiss={onClose} dirty={email.trim() !== ''}>
            <div className="w-full max-w-md rounded-lg bg-white shadow-xl">
                <div className="flex items-center justify-between border-b border-gray-100 px-5 py-4">
                    <h2 className="flex items-center gap-2 font-semibold text-gray-900">
                        <UserPlus className="h-5 w-5 text-brand-600" />
                        Invite a user
                    </h2>
                    <button onClick={onClose} className="rounded p-1 text-gray-400 hover:bg-gray-100">
                        <X className="h-4 w-4" />
                    </button>
                </div>

                <div className="space-y-4 p-5">
                    <div>
                        <label className="block text-sm font-medium text-gray-700">User's email</label>
                        <p className="mb-1.5 text-xs text-gray-500">
                            Enter the exact email of an existing account.
                        </p>
                        <div className="flex gap-2">
                            <input
                                type="email"
                                value={email}
                                onChange={(e) => { setEmail(e.target.value); setFound(null); }}
                                placeholder="person@example.com"
                                className="block w-full rounded-lg border border-gray-300 px-3 py-2 text-sm shadow-sm focus:border-brand-500 focus:outline-none focus:ring-4 focus:ring-brand-100"
                                onKeyDown={(e) => { if (e.key === 'Enter' && email.trim()) lookup.mutate(); }}
                            />
                            <button
                                onClick={() => lookup.mutate()}
                                disabled={!email.trim() || lookup.isPending}
                                className="inline-flex items-center gap-1.5 rounded-lg border border-gray-300 px-3 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50 disabled:opacity-50"
                            >
                                <Search className="h-4 w-4" />
                                Find
                            </button>
                        </div>
                    </div>

                    {found && (
                        <div className="flex items-center gap-3 rounded-md border border-green-200 bg-green-50 p-3">
                            <div className="flex h-9 w-9 items-center justify-center rounded-full bg-green-100 text-sm font-medium text-green-700">
                                {(displayName[0] ?? found.email[0] ?? '?').toUpperCase()}
                            </div>
                            <div className="flex-1">
                                {displayName && <div className="text-sm font-medium text-gray-900">{displayName}</div>}
                                <div className="text-sm text-gray-500">{found.email}</div>
                            </div>
                            <Check className="h-5 w-5 text-green-600" />
                        </div>
                    )}
                </div>

                <div className="flex justify-end gap-2 border-t border-gray-100 px-5 py-4">
                    <button onClick={onClose} className="rounded-lg border border-gray-300 px-3 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50">
                        Cancel
                    </button>
                    <button
                        onClick={() => invite.mutate()}
                        disabled={!found || invite.isPending}
                        className="rounded-lg bg-brand-gradient px-3 py-2 text-sm font-medium text-white hover:brightness-110 disabled:opacity-50"
                    >
                        {invite.isPending ? 'Sending...' : 'Send invitation'}
                    </button>
                </div>
            </div>
        </Overlay>
    );
}
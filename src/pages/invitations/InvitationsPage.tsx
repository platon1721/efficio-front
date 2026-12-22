import { Mail } from 'lucide-react';
import { PendingInvitations } from '../../components/invitations/PendingInvitations';

export function InvitationsPage() {
    return (
        <div className="mx-auto max-w-2xl space-y-6">
            <div>
                <h1 className="text-2xl font-bold text-gray-900">Invitations</h1>
                <p className="text-sm text-gray-500">Pending invitations to join a workspace</p>
            </div>

            <PendingInvitations
                emptyState={
                    <div className="rounded-lg border border-dashed border-gray-300 p-8 text-center">
                        <Mail className="mx-auto h-8 w-8 text-gray-300" />
                        <p className="mt-2 text-sm text-gray-500">No pending invitations.</p>
                    </div>
                }
            />
        </div>
    );
}
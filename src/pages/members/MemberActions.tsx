import { useMutation, useQueryClient } from '@tanstack/react-query';
import { Pause, Play, Trash2, X } from 'lucide-react';
import { toast } from 'sonner';
import { membersApi } from '../../api/members';
import { getApiError } from '../../api/client';
import type { TenantMember } from '../../types/api';

const button = 'inline-flex items-center gap-1 rounded-md px-2 py-1 text-xs font-medium disabled:opacity-50';
const neutral = `${button} text-gray-600 hover:bg-gray-100`;
const danger = `${button} text-red-600 hover:bg-red-50`;

/** What someone with members.manage can do with a member, depending on their status. */
export function MemberActions({ tenantId, member }: { tenantId: string; member: TenantMember }) {
    const queryClient = useQueryClient();
    const name = [member.firstName, member.lastName].filter(Boolean).join(' ') || member.email;

    const act = useMutation({
        mutationFn: ({ run }: { run: () => Promise<void>; done: string }) => run(),
        onSuccess: (_, { done }) => {
            toast.success(done);
            queryClient.invalidateQueries({ queryKey: ['members', tenantId] });
            queryClient.invalidateQueries({ queryKey: ['department-members'] });
        },
        onError: (error) => toast.error(getApiError(error).detail ?? 'Failed'),
    });

    const suspend = () => confirm(`Suspend ${name}? They keep their roles but can't use the company until you activate them.`)
        && act.mutate({ run: () => membersApi.suspend(tenantId, member.userId), done: 'Member suspended' });
    const activate = () => act.mutate({ run: () => membersApi.activate(tenantId, member.userId), done: 'Member activated' });
    const remove = () => confirm(`Remove ${name} from the company? They lose all their roles here.`)
        && act.mutate({ run: () => membersApi.remove(tenantId, member.userId), done: 'Member removed' });
    const cancel = () => act.mutate({ run: () => membersApi.remove(tenantId, member.userId), done: 'Invitation cancelled' });

    if (member.status === 'Invited') {
        return <button onClick={cancel} disabled={act.isPending} className={neutral}><X className="h-3.5 w-3.5" /> Cancel invitation</button>;
    }
    return (
        <div className="flex justify-end gap-1">
            {member.status === 'Suspended'
                ? <button onClick={activate} disabled={act.isPending} className={neutral}><Play className="h-3.5 w-3.5" /> Activate</button>
                : <button onClick={suspend} disabled={act.isPending} className={neutral}><Pause className="h-3.5 w-3.5" /> Suspend</button>}
            <button onClick={remove} disabled={act.isPending} className={danger}><Trash2 className="h-3.5 w-3.5" /> Remove</button>
        </div>
    );
}

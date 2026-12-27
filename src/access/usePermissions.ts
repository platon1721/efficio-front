import { useQuery } from '@tanstack/react-query';
import { useAuth } from '../auth/AuthProvider';
import { myApi } from '../api/my';

/**
 * What the user may do in one department, for pages that show a department from
 * the URL rather than the one picked in the context switcher. Company-wide
 * actions are checked in the tenant's root department. Until loaded: nothing.
 */
export function usePermissions(departmentId: string | undefined) {
    const { user } = useAuth();
    const { data, isLoading } = useQuery({
        queryKey: ['my-permissions', user?.id, departmentId],
        queryFn: () => myApi.getPermissions(departmentId!),
        enabled: !!departmentId && !!user,
        staleTime: 60 * 1000,
    });
    return {
        isLoading,
        can: (key: string) => data?.permissions.includes(key) ?? false,
        /** An owner of the company, or a platform admin. */
        isOwner: data?.isOwner ?? false,
        /** May give and take administration permissions here: the owner, or below the top department whoever manages roles from there. */
        isAdministrator: data?.isAdministrator ?? false,
    };
}

import { useQuery } from '@tanstack/react-query';
import { useAuth } from '../auth/AuthProvider';
import { myApi } from '../api/my';

/**
 * What the user may open in the company from the URL. The key starts like the one
 * in usePermissions, so a changed role refreshes both.
 */
export function useCompanyAccess(tenantId: string | undefined) {
    const { user } = useAuth();
    const { data: access, isLoading } = useQuery({
        queryKey: ['my-permissions', user?.id, 'company', tenantId],
        queryFn: () => myApi.getCompanyAccess(tenantId!),
        enabled: !!tenantId && !!user,
        staleTime: 60 * 1000,
        retry: false,
    });
    return { access, isLoading };
}

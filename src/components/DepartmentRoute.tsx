import { Outlet, useParams } from 'react-router-dom';
import { usePermissions } from '../access/usePermissions';
import { NoAccess } from './NoAccess';

/** Pages of one department, for whoever has any of the permissions there. The API checks this too. */
export function DepartmentRoute({ anyOf }: { anyOf: string[] }) {
    const { departmentId } = useParams<{ departmentId: string }>();
    const { can, isLoading } = usePermissions(departmentId);

    if (isLoading) return <p className="text-sm text-gray-500">Loading...</p>;
    return anyOf.some(can) ? <Outlet /> : <NoAccess />;
}

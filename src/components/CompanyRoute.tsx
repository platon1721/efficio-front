import { Outlet, useParams } from 'react-router-dom';
import { opensCompany } from '../access/companyAccess';
import { useCompanyAccess } from '../access/useCompanyAccess';
import type { CompanyAccess } from '../types/api';
import { NoAccess } from './NoAccess';

/** Company pages: one part of the management, or without an area any part of it. The API checks this too. */
export function CompanyRoute({ area }: { area?: keyof CompanyAccess }) {
    const { tenantId } = useParams<{ tenantId: string }>();
    const { access, isLoading } = useCompanyAccess(tenantId);

    if (isLoading) return <p className="text-sm text-gray-500">Loading...</p>;
    return (area ? access?.[area] : opensCompany(access)) ? <Outlet /> : <NoAccess />;
}

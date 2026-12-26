import { createBrowserRouter } from 'react-router-dom';
import { AppLayout } from './layouts/AppLayout';
import { ProtectedRoute } from './components/ProtectedRoute';
import { PlatformRoute } from './components/PlatformRoute';
import { LoginPage } from './pages/auth/LoginPage';
import { RegisterPage } from './pages/auth/RegisterPage';
import { DashboardPage } from './pages/dashboard/DashboardPage';
import { TenantsPage } from './pages/tenants/TenantsPage';
import { TenantDetailPage } from './pages/tenants/TenantDetailPage.tsx';
import { DepartmentsPage } from './pages/departments/DepartmentsPage';
import { DepartmentDetailPage } from './pages/departments/DepartmentDetailPage';
import { ModulesPage } from './pages/security/ModulesPage';
import { PermissionsPage } from './pages/security/PermissionsPage';
import { DepartmentTypesPage } from './pages/departments/DepartmentTypesPage';
import { MembersPage } from './pages/members/MembersPage';
import { RolesPage } from './pages/security/RolesPage';
import { InvitationsPage } from './pages/invitations/InvitationsPage';
import { DepartmentMembersPage } from './pages/departments/DepartmentMembersPage';
import { FeedbackPage} from "./pages/feedback/FeedbackPage";
import { PlatformTenantsPage } from './pages/platform/PlatformTenantsPage';
import { PlatformTenantPage } from './pages/platform/PlatformTenantPage';
import { TasksPage } from './pages/tasks/TasksPage';

export const router = createBrowserRouter([
    // Public routes
    { path: '/login', element: <LoginPage /> },
    { path: '/register', element: <RegisterPage /> },

    // Protected routes
    {
        element: <ProtectedRoute />,
        children: [
            {
                element: <AppLayout />,
                children: [
                    { path: '/', element: <DashboardPage /> },
                    // Companies the user belongs to
                    { path: '/tenants', element: <TenantsPage /> },
                    { path: '/tenants/:tenantId', element: <TenantDetailPage /> },
                    // Tenant departments
                    { path: '/tenants/:tenantId/departments', element: <DepartmentsPage /> },
                    { path: '/tenants/:tenantId/department-types', element: <DepartmentTypesPage /> },
                    { path: '/tenants/:tenantId/departments/:departmentId', element: <DepartmentDetailPage /> },
                    // Platform admins only
                    {
                        element: <PlatformRoute />,
                        children: [
                            { path: '/platform/tenants', element: <PlatformTenantsPage /> },
                            { path: '/platform/tenants/:tenantId', element: <PlatformTenantPage /> },
                            { path: '/modules', element: <ModulesPage /> },
                            { path: '/permissions', element: <PermissionsPage /> },
                        ],
                    },
                    // Members
                    { path: '/tenants/:tenantId/members', element: <MembersPage /> },
                    // department members
                    { path: '/tenants/:tenantId/departments/:departmentId/members', element: <DepartmentMembersPage /> },
                    // Roles
                    { path: '/tenants/:tenantId/departments/:departmentId/roles', element: <RolesPage /> },
                    // Invitations
                    { path: '/invitations', element: <InvitationsPage /> },
                    // Feedbacks
                    { path: '/feedbacks', element: <FeedbackPage /> },
                    // Notifications link to /feedback?open=… — keep both paths working.
                    { path: '/feedback', element: <FeedbackPage /> },
                    // Tasks
                    { path: 'tasks', element: <TasksPage /> }
                ],
            },
        ],
    },
]);
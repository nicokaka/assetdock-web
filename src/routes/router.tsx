import { createBrowserRouter } from 'react-router-dom'

// Shell components are eagerly loaded — always needed and tiny.
import { AuthenticatedShell } from '@/components/layout/authenticated-shell'
import { AppShell } from '@/components/layout/app-shell'
import { RouteErrorBoundary } from '@/components/layout/route-error-boundary'
import { PageSuspense } from '@/components/layout/page-suspense'
import {
  RedirectIfAuthenticated,
  RequireRole,
  RequireSession,
  RedirectIfConfigured,
} from '@/features/auth/components/session-guard'
import {
  canManageAssets,
  canManagePeople,
  canManageUsers,
  canViewAuditLogs,
  canViewImports,
  canViewUsers,
} from '@/features/auth/utils/permissions'
import { NotFoundPage } from '@/pages/not-found-page'

// Lazy page components — each loaded on demand as a separate JS chunk.
import {
  LoginPage,
  SetupPage,
  HomePage,
  AppOverviewPage,
  AssetsPage,
  AssetCreatePage,
  AssetDetailPage,
  AssetEditPage,
  UsersPage,
  UserCreatePage,
  UserDetailPage,
  UserEditPage,
  AuditLogsPage,
  ImportsPage,
  PeoplePage,
  PersonCreatePage,
  PersonDetailPage,
  PersonEditPage,
} from '@/routes/lazy-pages'

export const router = createBrowserRouter([
  {
    path: '/',
    element: <AppShell />,
    errorElement: <RouteErrorBoundary />,
    children: [
      {
        index: true,
        element: (
          <PageSuspense>
            <HomePage />
          </PageSuspense>
        ),
      },
      {
        path: 'setup',
        element: (
          <RedirectIfConfigured>
            <PageSuspense>
              <SetupPage />
            </PageSuspense>
          </RedirectIfConfigured>
        ),
      },
      {
        path: 'login',
        element: (
          <RedirectIfAuthenticated>
            <PageSuspense>
              <LoginPage />
            </PageSuspense>
          </RedirectIfAuthenticated>
        ),
      },
      {
        path: 'app',
        element: (
          <RequireSession>
            <AuthenticatedShell />
          </RequireSession>
        ),
        errorElement: <RouteErrorBoundary />,
        children: [
          {
            index: true,
            element: (
              <PageSuspense>
                <AppOverviewPage />
              </PageSuspense>
            ),
          },
          {
            path: 'assets',
            element: (
              <PageSuspense>
                <AssetsPage />
              </PageSuspense>
            ),
          },
          {
            path: 'assets/new',
            element: (
              <RequireRole allow={canManageAssets}>
                <PageSuspense>
                  <AssetCreatePage />
                </PageSuspense>
              </RequireRole>
            ),
          },
          {
            path: 'assets/:assetId',
            element: (
              <PageSuspense>
                <AssetDetailPage />
              </PageSuspense>
            ),
          },
          {
            path: 'assets/:assetId/edit',
            element: (
              <RequireRole allow={canManageAssets}>
                <PageSuspense>
                  <AssetEditPage />
                </PageSuspense>
              </RequireRole>
            ),
          },
          {
            path: 'users',
            element: (
              <RequireRole allow={canViewUsers}>
                <PageSuspense>
                  <UsersPage />
                </PageSuspense>
              </RequireRole>
            ),
          },
          {
            path: 'users/new',
            element: (
              <RequireRole allow={canManageUsers}>
                <PageSuspense>
                  <UserCreatePage />
                </PageSuspense>
              </RequireRole>
            ),
          },
          {
            path: 'users/:userId',
            element: (
              <RequireRole allow={canViewUsers}>
                <PageSuspense>
                  <UserDetailPage />
                </PageSuspense>
              </RequireRole>
            ),
          },
          {
            path: 'users/:userId/edit',
            element: (
              <RequireRole allow={canManageUsers}>
                <PageSuspense>
                  <UserEditPage />
                </PageSuspense>
              </RequireRole>
            ),
          },
          {
            path: 'people',
            element: (
              <PageSuspense>
                <PeoplePage />
              </PageSuspense>
            ),
          },
          {
            path: 'people/new',
            element: (
              <RequireRole allow={canManagePeople}>
                <PageSuspense>
                  <PersonCreatePage />
                </PageSuspense>
              </RequireRole>
            ),
          },
          {
            path: 'people/:personId',
            element: (
              <PageSuspense>
                <PersonDetailPage />
              </PageSuspense>
            ),
          },
          {
            path: 'people/:personId/edit',
            element: (
              <RequireRole allow={canManagePeople}>
                <PageSuspense>
                  <PersonEditPage />
                </PageSuspense>
              </RequireRole>
            ),
          },
          {
            path: 'audit-logs',
            element: (
              <RequireRole allow={canViewAuditLogs}>
                <PageSuspense>
                  <AuditLogsPage />
                </PageSuspense>
              </RequireRole>
            ),
          },
          {
            path: 'imports',
            element: (
              <RequireRole allow={canViewImports}>
                <PageSuspense>
                  <ImportsPage />
                </PageSuspense>
              </RequireRole>
            ),
          },
          {
            path: '*',
            element: <NotFoundPage />,
          },
        ],
      },
      {
        path: '*',
        element: <NotFoundPage />,
      },
    ],
  },
])

import { useNavigate, useParams } from 'react-router-dom'
import { useTranslation } from 'react-i18next'

import { buttonVariants } from '@/components/ui/button'
import { Breadcrumbs } from '@/components/ui/breadcrumbs'
import { Card, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { UserDetailView } from '@/features/users/components/user-detail-view'
import { AdminResetPasswordDialog } from '@/features/users/components/admin-reset-password-dialog'
import { useUserDetailQuery } from '@/features/users/hooks/use-users'
import { useSessionQuery } from '@/features/auth/hooks/use-session'
import { canManageUsers } from '@/features/auth/utils/permissions'
import { HttpError } from '@/lib/http-client'
import { usePageTitle } from '@/hooks/use-page-title'

export function UserDetailPage() {
  const navigate = useNavigate()
  const { t } = useTranslation()
  const { userId = '' } = useParams()
  const sessionQuery = useSessionQuery()
  const canEditUsers = canManageUsers(sessionQuery.data?.user.role)
  const userQuery = useUserDetailQuery(userId)

  const userLabel = userQuery.data?.fullName || t('breadcrumb.user', 'User')
  usePageTitle(userLabel)

  const isNotFound =
    userQuery.isError &&
    userQuery.error instanceof HttpError &&
    userQuery.error.status === 404

  return (
    <section className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Breadcrumbs
          items={[
            { label: t('app.header.users', 'Users'), href: '/app/users' },
            { label: userLabel },
          ]}
        />
        <div className="flex flex-wrap items-center gap-2">
          <button onClick={() => navigate('/app/users')} className={buttonVariants({ variant: 'outline', size: 'sm' })}>
            {t('userForm.back', 'Back to users')}
          </button>
          {userQuery.isSuccess && canEditUsers ? (
            <>
              <button
                onClick={() => navigate(`/app/users/${userId}/edit`)}
                className={buttonVariants({ variant: 'outline', size: 'sm' })}
              >
                {t('details.actions.edit', 'Edit user')}
              </button>
              <AdminResetPasswordDialog userId={userId} userRoles={userQuery.data.roles} />
            </>
          ) : null}
        </div>
      </div>

      {userQuery.isPending ? (
        <Card className="border-border shadow-none">
          <CardHeader>
            <CardTitle className="text-base font-medium">{t('details.loading', 'Loading...')}</CardTitle>
            <CardDescription>
              {t('details.loadingUser', 'Fetching the latest user details.')}
            </CardDescription>
          </CardHeader>
        </Card>
      ) : null}

      {isNotFound ? (
        <Card className="border-border shadow-none">
          <CardHeader>
            <CardTitle className="text-base font-medium">{t('details.user.notFound', 'User not found')}</CardTitle>
            <CardDescription>
              {t('app.users.emptyDescriptionFilters', 'The requested user is unavailable for the current session.')}
            </CardDescription>
          </CardHeader>
        </Card>
      ) : null}

      {userQuery.isError && !isNotFound ? (
        <Card className="border-border shadow-none">
          <CardHeader>
            <CardTitle className="text-base font-medium">{t('app.users.errorTitle', 'Unable to load user')}</CardTitle>
            <CardDescription>
              {t('app.users.errorDescription', 'Please refresh the page or try again in a moment.')}
            </CardDescription>
          </CardHeader>
        </Card>
      ) : null}

      {userQuery.isSuccess ? <UserDetailView user={userQuery.data} /> : null}
    </section>
  )
}

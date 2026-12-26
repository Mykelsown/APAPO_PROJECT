import { Link } from 'react-router-dom'
import type { ApiError } from '../api/errors'
import { Button, Card } from './ui'

export function ErrorState({ error, onRetry }: { error: ApiError; onRetry?: () => void }) {
  const isAuth = error.code === 'UNAUTHORIZED'
  return (
    <Card role="alert" className="space-y-3 text-center">
      <p className="text-[var(--color-ink)] font-semibold">
        {isAuth ? 'Your session has ended' : 'Something went wrong'}
      </p>
      <p className="type-support text-[var(--color-ink-muted)] font-medium">{error.message}</p>
      <div className="flex justify-center gap-2 pt-1">
        {isAuth && (
          <Link to="/signin">
            <Button>Sign in</Button>
          </Link>
        )}
        {onRetry && (
          <Button variant="secondary" onClick={onRetry}>
            Try again
          </Button>
        )}
      </div>
    </Card>
  )
}

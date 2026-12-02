// rigor: small (leaf worker under repo-root .rigor.md)
// Router guard (`DM-W459`): fail-CLOSED on screen permissions, redirect to /login only on a
// genuinely missing session (401); 5xx / network errors render a Retry state, never a logout.

import * as React from 'react';
import { Navigate } from 'react-router-dom';
import { hasAllowedScreen } from '../api/client';
import { isUnauthenticatedError, useAuthSession } from './auth-session';

/** Landing screens every signed-in user may open (prevents `/tasks` → `/tasks` redirect loops). */
const ALWAYS_ALLOWED_SCREENS: ReadonlySet<string> = new Set(['s_tasks', 's_profile']);

export function ProtectedScreen({
  screenId,
  children,
}: {
  readonly screenId?: string;
  readonly children: React.ReactElement;
}): React.ReactElement {
  const { me, loading, error, refresh } = useAuthSession();
  if (loading) {
    return (
      <div data-testid="auth-loading" style={{ padding: '24px', fontFamily: 'var(--font-brand)' }}>
        Loading session…
      </div>
    );
  }
  if (!me) {
    if (error && !isUnauthenticatedError(error)) {
      return (
        <div
          role="alert"
          data-testid="auth-error"
          style={{ padding: '24px', fontFamily: 'var(--font-brand)', display: 'flex', flexDirection: 'column', gap: '12px' }}
        >
          <strong>We could not check your session.</strong>
          <span>The service is temporarily unavailable. You have not been signed out.</span>
          <div>
            <button type="button" onClick={refresh} data-testid="auth-retry">
              Retry
            </button>
          </div>
        </div>
      );
    }
    return <Navigate to="/login" replace />;
  }
  if (
    screenId &&
    !ALWAYS_ALLOWED_SCREENS.has(screenId) &&
    !me.user.effective_permissions.allowed_screens.includes('*') &&
    !hasAllowedScreen(me, screenId)
  ) {
    return <Navigate to="/tasks" replace />;
  }
  return children;
}

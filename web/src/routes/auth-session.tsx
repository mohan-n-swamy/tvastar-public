// rigor: small (leaf worker under repo-root .rigor.md)
// Shared auth session (`/api/v1/auth/me`) — ONE fetch + ONE SSE subscription hoisted into
// `AuthSessionProvider` so route navigations never refetch `/auth/me` (M3, DM-W459).

import * as React from 'react';
import { fetchMe, isApiClientError, subscribeInvalidations, type AuthMePayload } from '../api/client';

export interface AuthSessionValue {
  readonly me: AuthMePayload | null;
  readonly loading: boolean;
  readonly error: unknown;
  readonly refresh: () => void;
}

const AuthSessionContext = React.createContext<AuthSessionValue | null>(null);

/** True only when the session is genuinely missing (HTTP 401); 5xx / network errors are NOT a logout. */
export function isUnauthenticatedError(error: unknown): boolean {
  return isApiClientError(error) && error.status === 401;
}

function useAuthSessionState(enabled: boolean): AuthSessionValue {
  const [me, setMe] = React.useState<AuthMePayload | null>(null);
  const [loading, setLoading] = React.useState<boolean>(enabled);
  const [error, setError] = React.useState<unknown>(null);
  const [tick, setTick] = React.useState<number>(0);

  const refresh = React.useCallback(() => setTick((t) => t + 1), []);

  React.useEffect(() => {
    if (!enabled) return undefined;
    const controller = new AbortController();
    void fetchMe(controller.signal)
      .then((payload) => {
        if (controller.signal.aborted) return;
        setMe(payload);
        setError(null);
      })
      .catch((err: unknown) => {
        if (controller.signal.aborted) return;
        setError(err);
        // Fail closed only on 401; keep the last good session across transient 5xx / network errors.
        if (isUnauthenticatedError(err)) setMe(null);
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });
    return () => controller.abort();
  }, [enabled, tick]);

  // Live-refresh permissions whenever role_policy or user_role_grant updates (DM-W459).
  React.useEffect(() => {
    if (!enabled) return undefined;
    return subscribeInvalidations(() => refresh(), {
      tables: ['role_policy', 'user_role_grant'],
    });
  }, [enabled, refresh]);

  return { me, loading, error, refresh };
}

export function AuthSessionProvider({ children }: { readonly children: React.ReactNode }): React.ReactElement {
  const value = useAuthSessionState(true);
  const memo = React.useMemo<AuthSessionValue>(
    () => ({ me: value.me, loading: value.loading, error: value.error, refresh: value.refresh }),
    [value.me, value.loading, value.error, value.refresh],
  );
  return <AuthSessionContext.Provider value={memo}>{children}</AuthSessionContext.Provider>;
}

/**
 * Shared session accessor. Inside `AuthSessionProvider` every caller shares one `/auth/me` fetch;
 * outside a provider (isolated screen mounts / tests) it falls back to a standalone fetch.
 */
export function useAuthSession(): AuthSessionValue {
  const ctx = React.useContext(AuthSessionContext);
  const standalone = useAuthSessionState(ctx === null);
  return ctx ?? standalone;
}

import type { AppConfigService } from '@org/backend-core';
import {
  DEFAULT_SCOPES,
  deriveCallbackUri,
  sharedProviderConfig,
} from '../oidc-provider-defaults';
import type { ResolvedOidcProvider } from '../resolve-oidc-config';

export const ENTRA_PROVIDER_ID = 'entra';

const DEFAULT_ENTRA_LABEL = 'Microsoft';

/** v2.0 issuer of one Entra ID tenant (GUID or verified domain). */
export const entraIssuer = (tenantId: string): string =>
  `https://login.microsoftonline.com/${encodeURIComponent(tenantId)}/v2.0`;

/**
 * Microsoft Entra ID (ex-Azure AD) as a preset: the starter user supplies
 * the tenant and the client id of an App registration; the secret is
 * optional (public client + PKCE when omitted). Declare
 * `.../api/auth/oidc/entra/callback` as a Web redirect URI on it.
 *
 * - **Single tenant only** (validated at boot): the accounts are the
 *   organisation's own, managed by its IT, so `requireVerifiedEmail` is off
 *   — Entra never sends `email_verified`.
 * - `email` is only present for accounts with a mailbox; the UPN in
 *   `preferred_username` is used instead when it is missing.
 * - **SSO**: the login page redirects straight here (`autoRedirect`) unless
 *   `OIDC_ENTRA_AUTO_REDIRECT=false`; `/login?local=1` keeps the form.
 *
 * Active only when tenant + client id are set **and** the callback origin
 * can be derived from `OIDC_REDIRECT_URI`.
 */
export function resolveEntraProvider(
  config: AppConfigService,
): ResolvedOidcProvider | null {
  const { tenantId, clientId, clientSecret, label, autoRedirect } =
    config.oidcEntra;
  if (!tenantId || !clientId) {
    return null;
  }

  const redirectUri = deriveCallbackUri(
    config.oidc.redirectUri,
    ENTRA_PROVIDER_ID,
  );
  if (!redirectUri) {
    return null;
  }

  return {
    id: ENTRA_PROVIDER_ID,
    label: label || DEFAULT_ENTRA_LABEL,
    issuer: entraIssuer(tenantId),
    clientId,
    clientSecret: clientSecret || undefined,
    redirectUri,
    scopes: DEFAULT_SCOPES,
    ...sharedProviderConfig(config),
    requireVerifiedEmail: false,
    emailFallbackClaim: 'preferred_username',
    autoRedirect: autoRedirect ?? true,
  };
}

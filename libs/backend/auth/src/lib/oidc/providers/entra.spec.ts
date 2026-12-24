import { buildTestConfig } from '@org/backend-testing';
import { resolveEntraProvider } from './entra';

const GENERIC_REDIRECT =
  'https://api.example/api/auth/oidc/generic/callback';
const ENTRA_REDIRECT = 'https://api.example/api/auth/oidc/entra/callback';
const TENANT = 'f1886cfb-9ea8-41f9-aa17-aa6ab7c89826';

describe('resolveEntraProvider', () => {
  it('is null unless tenant + client id are set', () => {
    expect(
      resolveEntraProvider(
        buildTestConfig({ OIDC_REDIRECT_URI: GENERIC_REDIRECT }),
      ),
    ).toBeNull();
    expect(
      resolveEntraProvider(
        buildTestConfig({
          OIDC_REDIRECT_URI: GENERIC_REDIRECT,
          OIDC_ENTRA_TENANT_ID: TENANT,
        }),
      ),
    ).toBeNull();
  });

  it('is null when no callback origin can be derived', () => {
    expect(
      resolveEntraProvider(
        buildTestConfig({
          OIDC_ENTRA_TENANT_ID: TENANT,
          OIDC_ENTRA_CLIENT_ID: 'entra-id',
        }),
      ),
    ).toBeNull();
  });

  it('builds the tenant issuer, trusts the tenant, falls back to the UPN and auto-redirects', () => {
    const provider = resolveEntraProvider(
      buildTestConfig({
        OIDC_REDIRECT_URI: GENERIC_REDIRECT,
        OIDC_ENTRA_TENANT_ID: TENANT,
        OIDC_ENTRA_CLIENT_ID: 'entra-id',
      }),
    );

    expect(provider).toEqual({
      id: 'entra',
      label: 'Microsoft',
      issuer: `https://login.microsoftonline.com/${TENANT}/v2.0`,
      clientId: 'entra-id',
      clientSecret: undefined,
      redirectUri: ENTRA_REDIRECT,
      scopes: 'openid profile email',
      frontendUrl: 'http://localhost:4200',
      postLoginRedirect: '/app',
      requireVerifiedEmail: false,
      emailFallbackClaim: 'preferred_username',
      autoRedirect: true,
    });
  });

  it('honours the secret, custom label and the auto-redirect opt-out', () => {
    const provider = resolveEntraProvider(
      buildTestConfig({
        OIDC_REDIRECT_URI: GENERIC_REDIRECT,
        OIDC_ENTRA_TENANT_ID: TENANT,
        OIDC_ENTRA_CLIENT_ID: 'entra-id',
        OIDC_ENTRA_CLIENT_SECRET: 'entra-secret',
        OIDC_ENTRA_LABEL: 'Compte entreprise',
        OIDC_ENTRA_AUTO_REDIRECT: false,
      }),
    );

    expect(provider).toMatchObject({
      label: 'Compte entreprise',
      clientSecret: 'entra-secret',
      autoRedirect: false,
    });
  });
});

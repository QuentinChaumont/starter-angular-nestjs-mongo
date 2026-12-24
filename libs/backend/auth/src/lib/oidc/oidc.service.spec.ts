import { buildTestConfig } from '@org/backend-testing';
import { OidcService } from './oidc.service';

const GENERIC_REDIRECT = 'https://api.example/api/auth/oidc/generic/callback';

describe('OidcService.listProviders', () => {
  it('flags only the Entra ID preset for the SSO auto-redirect', () => {
    const service = new OidcService(
      buildTestConfig({
        OIDC_ISSUER: 'https://idp.example',
        OIDC_CLIENT_ID: 'client-1',
        OIDC_REDIRECT_URI: GENERIC_REDIRECT,
        OIDC_ENTRA_TENANT_ID: 'contoso.com',
        OIDC_ENTRA_CLIENT_ID: 'entra-id',
      }),
    );

    expect(service.listProviders()).toEqual([
      { id: 'generic', label: 'SSO' },
      { id: 'entra', label: 'Microsoft', autoRedirect: true },
    ]);
  });

  it('lists Entra ID without the flag when auto-redirect is turned off', () => {
    const service = new OidcService(
      buildTestConfig({
        OIDC_REDIRECT_URI: GENERIC_REDIRECT,
        OIDC_ENTRA_TENANT_ID: 'contoso.com',
        OIDC_ENTRA_CLIENT_ID: 'entra-id',
        OIDC_ENTRA_AUTO_REDIRECT: false,
      }),
    );

    expect(service.listProviders()).toEqual([
      { id: 'entra', label: 'Microsoft' },
    ]);
  });
});

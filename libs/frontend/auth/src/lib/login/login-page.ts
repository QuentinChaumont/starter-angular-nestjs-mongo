import { HttpErrorResponse } from '@angular/common/http';
import {
  ChangeDetectionStrategy,
  Component,
  effect,
  inject,
  signal,
} from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { AsyncButtonDirective, FormErrors, PasswordRevealButton } from '@org/frontend-ui';
import { isApiError, OidcProviderInfo } from '@org/shared-contracts';
import { toSignal } from '@angular/core/rxjs-interop';
import { TranslocoPipe, TranslocoService } from '@jsverse/transloco';
import { AuthService } from '../auth.service';
import { sanitizeRedirect } from '../sanitize-redirect';
import { TwoFactorPrompt } from '../two-factor/two-factor-prompt';
import { AuthShell } from '../ui/auth-shell';

@Component({
  selector: 'lib-login-page',
  imports: [
    ReactiveFormsModule,
    RouterLink,
    MatFormFieldModule,
    MatInputModule,
    MatButtonModule,
    PasswordRevealButton,
    AsyncButtonDirective,
    FormErrors,
    TwoFactorPrompt,
    AuthShell,
    TranslocoPipe,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @if (pendingToken(); as token) {
      <lib-two-factor-prompt [pendingToken]="token" [redirectTo]="redirectTo" />
    } @else if (ssoProvider(); as sso) {
      <lib-auth-shell class="login">
        <p class="login__sso" role="status">
          {{ 'auth.login.redirecting' | transloco: { provider: sso.label } }}
        </p>
      </lib-auth-shell>
    } @else {
    <lib-auth-shell class="login">
      <h1>{{ 'auth.login.title' | transloco }}</h1>

      <form [formGroup]="form" (ngSubmit)="submit()">
        <mat-form-field appearance="outline">
          <mat-label>{{ 'common.email' | transloco }}</mat-label>
          <input
            matInput
            type="email"
            formControlName="email"
            autocomplete="username"
          />
        </mat-form-field>
        <lib-form-errors [control]="form.controls.email" />

        <mat-form-field appearance="outline">
          <mat-label>{{ 'common.password' | transloco }}</mat-label>
          <input
            #password
            matInput
            type="password"
            formControlName="password"
            autocomplete="current-password"
          />
          <lib-password-reveal-button matSuffix [input]="password" />
        </mat-form-field>
        <lib-form-errors [control]="form.controls.password" />

        @if (error()) {
          <p class="login__error" role="alert">{{ error() }}</p>
        }

        <button
          mat-flat-button
          color="primary"
          type="submit"
          [libAsyncButton]="submitting()"
          [busyDisabled]="form.invalid"
        >
          {{ 'auth.login.submit' | transloco }}
        </button>
      </form>
      <a class="login__forgot" routerLink="/forgot-password">
        {{ 'auth.login.forgot' | transloco }}
      </a>

      @if (oidcProviders().length) {
        <div class="login__divider" role="separator">
          <span>{{ 'auth.login.orContinueWith' | transloco }}</span>
        </div>
      }

      @for (provider of oidcProviders(); track provider.id) {
        <a
          mat-stroked-button
          class="login__provider"
          [href]="oidcUrl(provider)"
        >
          @if (provider.id === 'google') {
            <!-- Official Google "G" — must not be recoloured (branding guidelines). -->
            <svg
              class="login__provider-icon"
              xmlns="http://www.w3.org/2000/svg"
              viewBox="0 0 48 48"
              aria-hidden="true"
            >
              <path
                fill="#EA4335"
                d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z"
              />
              <path
                fill="#4285F4"
                d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z"
              />
              <path
                fill="#FBBC05"
                d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z"
              />
              <path
                fill="#34A853"
                d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z"
              />
            </svg>
          }
          {{ 'auth.login.with' | transloco: { provider: provider.label } }}
        </a>
      }

      @if (registrationEnabled()) {
        <a class="login__create" routerLink="/register" [queryParams]="{ redirectTo: redirectTo }">
          {{ 'auth.login.createAccount' | transloco }}
        </a>
      }
    </lib-auth-shell>
    }
  `,
  styles: `
    .login h1 {
      margin: 0;
      font-size: 1.125rem;
      font-weight: 600;
      letter-spacing: -0.01em;
    }
    .login form {
      display: flex;
      flex-direction: column;
      gap: 8px;
    }
    .login__error {
      color: var(--app-color-error);
      margin: 0;
    }
    .login__forgot {
      font-size: 0.8125rem;
    }
    .login__divider {
      display: flex;
      align-items: center;
      gap: var(--app-space-3);
      color: color-mix(in srgb, var(--app-color-on-surface) 50%, transparent);
      font-size: 0.75rem;
    }
    .login__divider::before,
    .login__divider::after {
      content: '';
      flex: 1;
      block-size: 1px;
      background: var(--app-color-outline);
    }
    .login__provider {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      gap: 8px;
    }
    .login__provider-icon {
      width: 18px;
      height: 18px;
    }
    .login__sso {
      margin: 0;
      text-align: center;
    }
    .login__create {
      font-size: 0.8125rem;
      text-align: center;
    }
  `,
})
export class LoginPage {
  private readonly fb = inject(FormBuilder);
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);
  private readonly transloco = inject(TranslocoService);

  protected readonly form = this.fb.nonNullable.group({
    email: ['', [Validators.required, Validators.email]],
    password: ['', [Validators.required]],
  });

  protected readonly submitting = signal(false);
  protected readonly error = signal<string | null>(null);
  /** Set once a password login comes back with a 2FA challenge. */
  protected readonly pendingToken = signal<string | null>(null);

  protected readonly redirectTo = sanitizeRedirect(
    this.route.snapshot.queryParamMap.get('redirectTo'),
  );

  protected readonly oidcProviders = toSignal(this.auth.oidcProviders(), {
    initialValue: [] as OidcProviderInfo[],
  });

  /**
   * SSO: `/login?local=1` (set after a logout or a failed SSO callback, and
   * usable by hand for a local admin account) keeps the form on screen.
   */
  private readonly localLogin =
    this.route.snapshot.queryParamMap.has('local');

  /** The provider the page is redirecting to (SSO), if any. */
  protected readonly ssoProvider = signal<OidcProviderInfo | null>(null);

  constructor() {
    effect(() => {
      const sso = this.oidcProviders().find((p) => p.autoRedirect);
      if (!sso || this.localLogin || this.ssoProvider()) {
        return;
      }
      this.ssoProvider.set(sso);
      this.auth.startOidcLogin(sso, this.redirectTo);
    });
  }

  protected readonly registrationEnabled = toSignal(
    this.auth.registrationEnabled(),
    { initialValue: false },
  );

  protected oidcUrl(provider: OidcProviderInfo): string {
    return this.auth.oidcLoginUrl(provider, this.redirectTo);
  }

  protected submit(): void {
    if (this.form.invalid || this.submitting()) {
      return;
    }
    this.submitting.set(true);
    this.error.set(null);
    this.auth.login(this.form.getRawValue()).subscribe({
      next: (outcome) => {
        if (outcome.kind === 'two-factor') {
          this.submitting.set(false);
          this.pendingToken.set(outcome.pendingToken);
          return;
        }
        void this.router.navigateByUrl(this.redirectTo);
      },
      error: (err: unknown) => {
        this.submitting.set(false);
        const body = err instanceof HttpErrorResponse ? err.error : null;
        this.error.set(
          isApiError(body)
            ? body.message
            : this.transloco.translate('auth.login.invalid'),
        );
      },
    });
  }
}

import { Injectable, inject } from '@angular/core';
import { OidcSecurityService } from 'angular-auth-oidc-client';
import { defer, map, shareReplay, Observable } from 'rxjs';
import { authConfig, cognitoDomain } from '../config/auth.config';
import { decodeJwt, JwtPayload } from '../utils/jwt.utils';
import type { UserRole } from '../models/user-role.model';

@Injectable({
  providedIn: 'root'
})
export class AuthService {

  private readonly oidcSecurityService = inject(OidcSecurityService);

  private readonly initialization$ = defer(() =>
    this.oidcSecurityService.checkAuth()
  ).pipe(
    shareReplay({
      bufferSize: 1,
      refCount: false
    })
  );

  readonly isAuthenticated$ =
    this.oidcSecurityService.isAuthenticated$.pipe(
      map(result => result.isAuthenticated)
    );

  readonly userData$ =
    this.oidcSecurityService.userData$;

  initialize() {
    return this.initialization$;
  }

  login(): void {
    this.oidcSecurityService.authorize();
  }

  getAccessToken() {
    return this.oidcSecurityService.getAccessToken();
  }

  getIdToken() {
    return this.oidcSecurityService.getIdToken();
  }

  getAccessTokenClaims() {
    return this.getAccessToken().pipe(
      map((token): JwtPayload | null => {
        if (!token) {
          return null;
        }

        return decodeJwt(token);
      })
    );
  }

  getUserRoles(): Observable<UserRole[]> {
    return this.getAccessTokenClaims().pipe(
      map((claims): UserRole[] => {

        const groups = claims?.['cognito:groups'];

        if (!Array.isArray(groups)) {
          return [];
        }

        return groups.filter(
          (group): group is UserRole =>
            group === 'READER' || group === 'ADMIN'
        );

      })
    );
  }


  logout(): void {
    this.oidcSecurityService.logoffLocal();

    const logoutUrl = new URL('/logout', cognitoDomain);

    logoutUrl.searchParams.set(
      'client_id',
      authConfig.clientId!
    );

    logoutUrl.searchParams.set(
      'logout_uri',
      authConfig.postLogoutRedirectUri!
    );

    window.location.assign(logoutUrl.toString());
  }

}

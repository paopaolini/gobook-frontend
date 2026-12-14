import { inject } from '@angular/core';
import {
  HttpErrorResponse,
  HttpInterceptorFn
} from '@angular/common/http';
import { Router } from '@angular/router';
import {
  catchError,
  map,
  of,
  switchMap,
  take,
  throwError
} from 'rxjs';

import { AuthService } from '../auth/auth.service';
import { apiConfig, ApiConfig } from '../config/api.config';
import { decodeJwt, isTokenExpired } from '../utils/jwt.utils';

/**
 * Determina si una URL pertenece a la API autorizada de goBook.
 *
 * Compara el origen exacto (esquema, host y puerto) y el prefijo de ruta
 * completo, de modo que dominios similares (p. ej. localhost:8080.evil.com),
 * otros puertos o rutas como /api/v10 no reciben el token.
 */
export function isAuthorizedApiUrl(
  url: string,
  config: ApiConfig = apiConfig
): boolean {

  let target: URL;

  try {
    target = new URL(url, globalThis.location?.href);
  } catch {
    return false;
  }

  if (target.origin !== config.apiOrigin) {
    return false;
  }

  const prefix = config.apiPathPrefix;

  return target.pathname === prefix
    || target.pathname.startsWith(`${prefix}/`);

}

/**
 * Adjunta el Access Token (nunca el ID Token) a las solicitudes dirigidas
 * a la API de goBook y gestiona las respuestas 401 y 403 sin reintentos.
 * Las solicitudes a otros destinos (Cognito, Open Library, etc.) pasan
 * sin modificaciones. Nunca registra tokens.
 */
export const authInterceptor: HttpInterceptorFn = (req, next) => {

  if (!isAuthorizedApiUrl(req.url)) {
    return next(req);
  }

  const authService = inject(AuthService);
  const router = inject(Router);

  return authService.getAccessToken().pipe(

    take(1),

    map(token =>
      token && !isTokenExpired(decodeJwt(token))
        ? token
        : null
    ),

    catchError(() => of(null)),

    switchMap(token => {

      const shouldAttach =
        token !== null && !req.headers.has('Authorization');

      return next(
        shouldAttach
          ? req.clone({
              setHeaders: { Authorization: `Bearer ${token}` }
            })
          : req
      );

    }),

    catchError((error: unknown) => {

      if (error instanceof HttpErrorResponse) {

        if (error.status === 401) {
          authService.clearLocalSession();
          void router.navigate(['/']);
        } else if (error.status === 403) {
          void router.navigate(['/forbidden']);
        }

      }

      return throwError(() => error);

    })

  );

};

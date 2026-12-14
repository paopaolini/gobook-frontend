import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import {
  catchError,
  forkJoin,
  map,
  of,
  switchMap,
  take
} from 'rxjs';

import { AuthService } from '../auth/auth.service';
import type { UserRole } from '../models/user-role.model';

/**
 * Crea un guard que permite la navegación solamente cuando el usuario
 * autenticado posee al menos uno de los roles indicados.
 *
 * Es autosuficiente: espera la inicialización y comprueba la sesión por
 * sí mismo, sin depender del orden de ejecución de otros guards.
 * Ante cualquier error, claim incorrecto o lista vacía, deniega el acceso.
 *
 * Solo controla la navegación; la autorización efectiva es del backend.
 */
export function roleGuard(allowedRoles: readonly UserRole[]): CanActivateFn {

  const requiredRoles = [...allowedRoles];

  return () => {

    const authService = inject(AuthService);
    const router = inject(Router);

    const homeUrl = router.createUrlTree(['/']);
    const forbiddenUrl = router.createUrlTree(['/forbidden']);

    if (requiredRoles.length === 0) {
      return of(forbiddenUrl);
    }

    return authService.initialize().pipe(

      switchMap(() =>
        authService.isAuthenticated$.pipe(take(1))
      ),

      switchMap(isAuthenticated => {

        if (!isAuthenticated) {
          return of(homeUrl);
        }

        return forkJoin({
          expired: authService.isAccessTokenExpired().pipe(take(1)),
          roles: authService.getUserRoles().pipe(take(1))
        }).pipe(
          map(({ expired, roles }) => {

            if (expired) {
              return homeUrl;
            }

            return roles.some(role => requiredRoles.includes(role))
              ? true
              : forbiddenUrl;

          })
        );

      }),

      catchError(() => of(homeUrl))

    );

  };

}

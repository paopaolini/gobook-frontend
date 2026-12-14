
import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { catchError, map, of, switchMap, take } from 'rxjs';

import { AuthService } from '../auth/auth.service';

export const authGuard: CanActivateFn = () => {

  const authService = inject(AuthService);
  const router = inject(Router);

  return authService.initialize().pipe(

    switchMap(() =>
      authService.isAuthenticated$.pipe(
        take(1)
      )
    ),

    map(isAuthenticated =>
      isAuthenticated
        ? true
        : router.createUrlTree(['/'])
    ),

    catchError(() =>
      of(router.createUrlTree(['/']))
    )

  );

};

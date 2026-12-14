import { TestBed } from '@angular/core/testing';
import {
  ActivatedRouteSnapshot,
  CanActivateFn,
  Router,
  RouterStateSnapshot,
  UrlTree,
  provideRouter
} from '@angular/router';
import {
  BehaviorSubject,
  Observable,
  Subject,
  firstValueFrom,
  of,
  throwError
} from 'rxjs';
import {
  beforeEach,
  describe,
  expect,
  it,
  vi
} from 'vitest';

import { AuthService } from '../auth/auth.service';
import type { UserRole } from '../models/user-role.model';
import { roleGuard } from './role.guard';

describe('roleGuard', () => {

  let isAuthenticated$: BehaviorSubject<boolean>;
  let router: Router;

  let authServiceMock: {
    initialize: ReturnType<typeof vi.fn>;
    isAuthenticated$: BehaviorSubject<boolean>;
    getUserRoles: ReturnType<typeof vi.fn>;
    isAccessTokenExpired: ReturnType<typeof vi.fn>;
  };

  beforeEach(() => {

    isAuthenticated$ = new BehaviorSubject<boolean>(true);

    authServiceMock = {
      initialize: vi.fn().mockReturnValue(
        of({ isAuthenticated: true })
      ),
      isAuthenticated$,
      getUserRoles: vi.fn().mockReturnValue(of<UserRole[]>([])),
      isAccessTokenExpired: vi.fn().mockReturnValue(of(false))
    };

    TestBed.configureTestingModule({
      providers: [
        provideRouter([]),
        {
          provide: AuthService,
          useValue: authServiceMock
        }
      ]
    });

    router = TestBed.inject(Router);

  });

  function executeGuard(
    guard: CanActivateFn = roleGuard(['ADMIN'])
  ): Observable<boolean | UrlTree> {

    return TestBed.runInInjectionContext(() =>
      guard(
        {} as ActivatedRouteSnapshot,
        {} as RouterStateSnapshot
      )
    ) as Observable<boolean | UrlTree>;

  }

  function urlOf(result: boolean | UrlTree): string {
    return result instanceof UrlTree
      ? router.serializeUrl(result)
      : String(result);
  }

  it('should allow ADMIN user to access admin route', async () => {
    authServiceMock.getUserRoles.mockReturnValue(of(['ADMIN']));

    const result = await firstValueFrom(executeGuard());

    expect(result).toBe(true);
  });

  it('should allow user with READER and ADMIN roles', async () => {
    authServiceMock.getUserRoles.mockReturnValue(of(['READER', 'ADMIN']));

    const result = await firstValueFrom(executeGuard());

    expect(result).toBe(true);
  });

  it('should redirect READER user to forbidden page', async () => {
    authServiceMock.getUserRoles.mockReturnValue(of(['READER']));

    const result = await firstValueFrom(executeGuard());

    expect(urlOf(result)).toBe('/forbidden');
  });

  it('should deny access when user has no recognized roles', async () => {
    authServiceMock.getUserRoles.mockReturnValue(of([]));

    const result = await firstValueFrom(executeGuard());

    expect(urlOf(result)).toBe('/forbidden');
  });

  it('should redirect unauthenticated user to home', async () => {
    isAuthenticated$.next(false);
    authServiceMock.getUserRoles.mockReturnValue(of(['ADMIN']));

    const result = await firstValueFrom(executeGuard());

    expect(urlOf(result)).toBe('/');
    expect(authServiceMock.getUserRoles).not.toHaveBeenCalled();
  });

  it('should redirect to home when access token is expired', async () => {
    authServiceMock.getUserRoles.mockReturnValue(of(['ADMIN']));
    authServiceMock.isAccessTokenExpired.mockReturnValue(of(true));

    const result = await firstValueFrom(executeGuard());

    expect(urlOf(result)).toBe('/');
  });

  it('should deny access when initialization fails', async () => {
    authServiceMock.initialize.mockReturnValue(
      throwError(() => new Error('Authentication error'))
    );
    authServiceMock.getUserRoles.mockReturnValue(of(['ADMIN']));

    const result = await firstValueFrom(executeGuard());

    expect(urlOf(result)).toBe('/');
  });

  it('should deny access when role extraction fails', async () => {
    authServiceMock.getUserRoles.mockReturnValue(
      throwError(() => new Error('Claims error'))
    );

    const result = await firstValueFrom(executeGuard());

    expect(urlOf(result)).toBe('/');
  });

  it('should deny access when no roles are configured', async () => {
    authServiceMock.getUserRoles.mockReturnValue(of(['ADMIN']));

    const result = await firstValueFrom(executeGuard(roleGuard([])));

    expect(urlOf(result)).toBe('/forbidden');
    expect(authServiceMock.initialize).not.toHaveBeenCalled();
  });

  it('should wait for initialization before checking roles', async () => {
    const initialization$ = new Subject<{ isAuthenticated: boolean }>();

    authServiceMock.initialize.mockReturnValue(initialization$);
    authServiceMock.getUserRoles.mockReturnValue(of(['ADMIN']));

    const resultPromise = firstValueFrom(executeGuard());

    expect(authServiceMock.getUserRoles).not.toHaveBeenCalled();

    initialization$.next({ isAuthenticated: true });
    initialization$.complete();

    expect(await resultPromise).toBe(true);
  });

  it('should use the current authentication state', async () => {
    authServiceMock.initialize.mockReturnValue(
      of({ isAuthenticated: true })
    );
    isAuthenticated$.next(false);
    authServiceMock.getUserRoles.mockReturnValue(of(['ADMIN']));

    const result = await firstValueFrom(executeGuard());

    expect(urlOf(result)).toBe('/');
  });

});

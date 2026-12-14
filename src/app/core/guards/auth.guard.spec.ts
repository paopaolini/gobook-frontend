import { TestBed } from '@angular/core/testing';
import {
  ActivatedRouteSnapshot,
  RouterStateSnapshot,
  Router,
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
import { authGuard } from './auth.guard';

describe('authGuard', () => {

  let isAuthenticated$: BehaviorSubject<boolean>;
  let router: Router;

  let authServiceMock: {
    initialize: ReturnType<typeof vi.fn>;
    isAuthenticated$: BehaviorSubject<boolean>;
  };

  beforeEach(() => {

    isAuthenticated$ = new BehaviorSubject<boolean>(false);

    authServiceMock = {
      initialize: vi.fn().mockReturnValue(
        of({ isAuthenticated: false })
      ),
      isAuthenticated$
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

  function executeGuard(): Observable<boolean | UrlTree> {

    return TestBed.runInInjectionContext(() =>
      authGuard(
        {} as ActivatedRouteSnapshot,
        {} as RouterStateSnapshot
      )
    ) as Observable<boolean | UrlTree>;

  }

  it('should allow access when user is authenticated', async () => {

    isAuthenticated$.next(true);

    const result = await firstValueFrom(executeGuard());

    expect(result).toBe(true);

  });

  it('should redirect unauthenticated users', async () => {

    const result = await firstValueFrom(executeGuard());

    expect(result).toBeInstanceOf(UrlTree);

    expect(router.serializeUrl(result as UrlTree))
      .toBe('/');

  });

  it('should redirect when authentication initialization fails', async () => {

    authServiceMock.initialize.mockReturnValue(
      throwError(() => new Error('Authentication error'))
    );

    const result = await firstValueFrom(executeGuard());

    expect(result).toBeInstanceOf(UrlTree);

    expect(router.serializeUrl(result as UrlTree))
      .toBe('/');

  });

  it('should wait for authentication initialization', async () => {

    const initialization$ = new Subject<{
      isAuthenticated: boolean;
    }>();

    authServiceMock.initialize.mockReturnValue(
      initialization$
    );

    const observer = vi.fn();

    const subscription = executeGuard().subscribe(observer);

    expect(observer).not.toHaveBeenCalled();

    isAuthenticated$.next(true);

    initialization$.next({
      isAuthenticated: true
    });

    initialization$.complete();

    expect(observer).toHaveBeenCalledTimes(1);
    expect(observer).toHaveBeenCalledWith(true);

    subscription.unsubscribe();

  });

  it('should use current authentication state', async () => {

    authServiceMock.initialize.mockReturnValue(
      of({ isAuthenticated: true })
    );

    isAuthenticated$.next(false);

    const result = await firstValueFrom(executeGuard());

    expect(result).toBeInstanceOf(UrlTree);

    expect(router.serializeUrl(result as UrlTree))
      .toBe('/');

  });

});

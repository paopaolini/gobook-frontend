import { TestBed } from '@angular/core/testing';
import { OidcSecurityService } from 'angular-auth-oidc-client';
import {BehaviorSubject,Observable,Subject,firstValueFrom,of} from 'rxjs';
import { AuthService } from './auth.service';

function createJwtToken(payload: object): string {
  const encode = (value: object): string =>
    btoa(JSON.stringify(value))
      .replace(/=/g, '')
      .replace(/\+/g, '-')
      .replace(/\//g, '_');

  return `${encode({ alg: 'none', typ: 'JWT' })}.${encode(payload)}.signature`;
}

describe('AuthService', () => {

  let service: AuthService;

  let authState$: BehaviorSubject<{
    isAuthenticated: boolean;
  }>;

  let oidcServiceMock: {
    isAuthenticated$: typeof authState$;
    userData$: Observable<{ userData: null }>;
    checkAuth: ReturnType<typeof vi.fn>;
    authorize: ReturnType<typeof vi.fn>;
    getAccessToken: ReturnType<typeof vi.fn>;
    getIdToken: ReturnType<typeof vi.fn>;
    logoffLocal: ReturnType<typeof vi.fn>;
  };

  beforeEach(() => {

    authState$ = new BehaviorSubject<{
        isAuthenticated: boolean;
    }>({
    isAuthenticated: false
    });

    oidcServiceMock = {
      isAuthenticated$: authState$,

      userData$: of({
        userData: null
      }),

      checkAuth: vi.fn().mockReturnValue(
        of({ isAuthenticated: false })
      ),

      authorize: vi.fn(),

      getAccessToken: vi.fn().mockReturnValue(
        of('mock-access-token')
      ),

      getIdToken: vi.fn().mockReturnValue(
        of('mock-id-token')
      ),

      logoffLocal: vi.fn()
    };

    TestBed.configureTestingModule({
      providers: [
        AuthService,
        {
          provide: OidcSecurityService,
          useValue: oidcServiceMock
        }
      ]
    });

    service = TestBed.inject(AuthService);

  });

  it('should create the service', () => {
    expect(service).toBeTruthy();
  });

  it('should return false when user is not authenticated', async () => {

    const result = await firstValueFrom(
      service.isAuthenticated$
    );

    expect(result).toBe(false);

  });

  it('should return true when user is authenticated', async () => {

    authState$.next({
      isAuthenticated: true
    });

    const result = await firstValueFrom(
      service.isAuthenticated$
    );

    expect(result).toBe(true);

  });

  it('should initialize authentication', async () => {

    await firstValueFrom(service.initialize());

    expect(oidcServiceMock.checkAuth)
      .toHaveBeenCalledTimes(1);

  });

  it('should authorize login', () => {

    service.login();

    expect(oidcServiceMock.authorize)
      .toHaveBeenCalledTimes(1);

  });

  it('should return the access token', async () => {

    const token = await firstValueFrom(
      service.getAccessToken()
    );

    expect(token).toBe('mock-access-token');

    expect(oidcServiceMock.getAccessToken)
      .toHaveBeenCalledTimes(1);

  });

  it('should return the ID token', async () => {

    const token = await firstValueFrom(
      service.getIdToken()
    );

    expect(token).toBe('mock-id-token');

    expect(oidcServiceMock.getIdToken)
      .toHaveBeenCalledTimes(1);

  });

  it('should return READER access token claims', async () => {

    const payload = {
      sub: 'mock-reader-id',
      token_use: 'access',
      'cognito:groups': ['READER'],
      scope: 'openid email gobook-api/access'
    };

    const encodedPayload = btoa(JSON.stringify(payload))
      .replace(/\+/g, '-')
      .replace(/\//g, '_')
      .replace(/=+$/, '');

    const token = `header.${encodedPayload}.signature`;

    oidcServiceMock.getAccessToken.mockReturnValue(
      of(token)
    );

    const claims = await firstValueFrom(
      service.getAccessTokenClaims()
    );

    expect(claims).toEqual(payload);

  });

  it('should return ADMIN access token claims', async () => {

    const payload = {
      sub: 'mock-admin-id',
      token_use: 'access',
      'cognito:groups': ['ADMIN'],
      scope: 'openid email gobook-api/access'
    };

    const encodedPayload = btoa(JSON.stringify(payload))
      .replace(/\+/g, '-')
      .replace(/\//g, '_')
      .replace(/=+$/, '');

    const token = `header.${encodedPayload}.signature`;

    oidcServiceMock.getAccessToken.mockReturnValue(
      of(token)
    );

    const claims = await firstValueFrom(
      service.getAccessTokenClaims()
    );

    expect(claims).toEqual(payload);

  });

  it('should return null when access token is empty', async () => {

    oidcServiceMock.getAccessToken.mockReturnValue(
      of('')
    );

    const claims = await firstValueFrom(
      service.getAccessTokenClaims()
    );

    expect(claims).toBeNull();

  });


  it('should return null when access token is invalid', async () => {

    oidcServiceMock.getAccessToken.mockReturnValue(
      of('invalid-token')
    );

    const claims = await firstValueFrom(
      service.getAccessTokenClaims()
    );

    expect(claims).toBeNull();

  });

  it('should defer authentication until subscribed', async () => {

    const initialization$ = service.initialize();

    expect(oidcServiceMock.checkAuth)
      .not.toHaveBeenCalled();

    await firstValueFrom(initialization$);

    expect(oidcServiceMock.checkAuth)
      .toHaveBeenCalledTimes(1);

  });

  it('should share concurrent authentication initialization', async () => {

    const response$ = new Subject<{
      isAuthenticated: boolean;
    }>();

    oidcServiceMock.checkAuth.mockReturnValue(
      response$
    );

    const first = firstValueFrom(
      service.initialize()
    );

    const second = firstValueFrom(
      service.initialize()
    );

    expect(oidcServiceMock.checkAuth)
      .toHaveBeenCalledTimes(1);

    response$.next({
      isAuthenticated: true
    });

    response$.complete();

    const results = await Promise.all([
      first,
      second
    ]);

    expect(results).toEqual([
      { isAuthenticated: true },
      { isAuthenticated: true }
    ]);

  });

  it('should reuse completed authentication initialization', async () => {

    const first = await firstValueFrom(
      service.initialize()
    );

    const second = await firstValueFrom(
      service.initialize()
    );

    expect(first).toEqual(second);

    expect(oidcServiceMock.checkAuth)
      .toHaveBeenCalledTimes(1);

  });

it('should return READER role', async () => {
  vi.spyOn(service, 'getAccessToken').mockReturnValue(
    of(createJwtToken({ 'cognito:groups': ['READER'] }))
  );

  const roles = await firstValueFrom(service.getUserRoles());

  expect(roles).toEqual(['READER']);
});

it('should return ADMIN role', async () => {
  vi.spyOn(service, 'getAccessToken').mockReturnValue(
    of(createJwtToken({ 'cognito:groups': ['ADMIN'] }))
  );

  const roles = await firstValueFrom(service.getUserRoles());

  expect(roles).toEqual(['ADMIN']);
});

it('should return both roles', async () => {
  vi.spyOn(service, 'getAccessToken').mockReturnValue(
    of(createJwtToken({
      'cognito:groups': ['READER', 'ADMIN']
    }))
  );

  const roles = await firstValueFrom(service.getUserRoles());

  expect(roles).toEqual(['READER', 'ADMIN']);
});

it('should return empty array when groups are missing', async () => {
  vi.spyOn(service, 'getAccessToken').mockReturnValue(
    of(createJwtToken({ sub: 'user-123' }))
  );

  const roles = await firstValueFrom(service.getUserRoles());

  expect(roles).toEqual([]);
});

it('should ignore unknown groups', async () => {
  vi.spyOn(service, 'getAccessToken').mockReturnValue(
    of(createJwtToken({
      'cognito:groups': ['READER', 'UNKNOWN']
    }))
  );

  const roles = await firstValueFrom(service.getUserRoles());

  expect(roles).toEqual(['READER']);
});

it('should return empty array when access token is invalid', async () => {
  vi.spyOn(service, 'getAccessToken').mockReturnValue(
    of('invalid-token')
  );

  const roles = await firstValueFrom(service.getUserRoles());

  expect(roles).toEqual([]);
    });

  it('should return scopes from the access token', async () => {
    vi.spyOn(service, 'getAccessToken').mockReturnValue(
      of(createJwtToken({ scope: 'openid email gobook-api/access' }))
    );

    const scopes = await firstValueFrom(service.getScopes());

    expect(scopes).toEqual(['openid', 'email', 'gobook-api/access']);
  });

  it('should return empty scopes when scope claim is missing', async () => {
    vi.spyOn(service, 'getAccessToken').mockReturnValue(
      of(createJwtToken({ sub: 'user-123' }))
    );

    const scopes = await firstValueFrom(service.getScopes());

    expect(scopes).toEqual([]);
  });

  it('should return empty scopes when scope claim is not a string', async () => {
    vi.spyOn(service, 'getAccessToken').mockReturnValue(
      of(createJwtToken({ scope: ['gobook-api/access'] }))
    );

    const scopes = await firstValueFrom(service.getScopes());

    expect(scopes).toEqual([]);
  });

  it('should return empty scopes when access token is invalid', async () => {
    vi.spyOn(service, 'getAccessToken').mockReturnValue(
      of('invalid-token')
    );

    const scopes = await firstValueFrom(service.getScopes());

    expect(scopes).toEqual([]);
  });

  it('should detect the required API scope', async () => {
    vi.spyOn(service, 'getAccessToken').mockReturnValue(
      of(createJwtToken({ scope: 'openid gobook-api/access' }))
    );

    expect(await firstValueFrom(service.hasScope('gobook-api/access')))
      .toBe(true);
  });

  it('should not match a partial scope name', async () => {
    vi.spyOn(service, 'getAccessToken').mockReturnValue(
      of(createJwtToken({ scope: 'openid gobook-api/access-extra' }))
    );

    expect(await firstValueFrom(service.hasScope('gobook-api/access')))
      .toBe(false);
  });

  it('should report a valid access token as not expired', async () => {
    const exp = Math.floor(Date.now() / 1000) + 3600;

    vi.spyOn(service, 'getAccessToken').mockReturnValue(
      of(createJwtToken({ exp }))
    );

    expect(await firstValueFrom(service.isAccessTokenExpired()))
      .toBe(false);
  });

  it('should report an expired access token as expired', async () => {
    const exp = Math.floor(Date.now() / 1000) - 60;

    vi.spyOn(service, 'getAccessToken').mockReturnValue(
      of(createJwtToken({ exp }))
    );

    expect(await firstValueFrom(service.isAccessTokenExpired()))
      .toBe(true);
  });

  it('should report a missing access token as expired', async () => {
    vi.spyOn(service, 'getAccessToken').mockReturnValue(of(''));

    expect(await firstValueFrom(service.isAccessTokenExpired()))
      .toBe(true);
  });

  it('should clear the local session without redirecting', () => {
    service.clearLocalSession();

    expect(oidcServiceMock.logoffLocal).toHaveBeenCalledTimes(1);
  });

});

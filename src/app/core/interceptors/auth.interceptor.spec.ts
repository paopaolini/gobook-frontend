import { TestBed } from '@angular/core/testing';
import {
  HttpClient,
  HttpErrorResponse,
  provideHttpClient,
  withInterceptors
} from '@angular/common/http';
import {
  HttpTestingController,
  provideHttpClientTesting
} from '@angular/common/http/testing';
import { Router, provideRouter } from '@angular/router';
import { firstValueFrom, of, throwError } from 'rxjs';
import {
  afterEach,
  beforeEach,
  describe,
  expect,
  it,
  vi
} from 'vitest';

import { AuthService } from '../auth/auth.service';
import { authInterceptor, isAuthorizedApiUrl } from './auth.interceptor';

function createJwtToken(payload: object): string {
  const encode = (value: object): string =>
    btoa(JSON.stringify(value))
      .replace(/=/g, '')
      .replace(/\+/g, '-')
      .replace(/\//g, '_');

  return `${encode({ alg: 'none', typ: 'JWT' })}.${encode(payload)}.signature`;
}

const API_URL = 'http://localhost:8080/api/v1/books';

describe('isAuthorizedApiUrl', () => {

  it('should accept the configured API origin and prefix', () => {
    expect(isAuthorizedApiUrl('http://localhost:8080/api/v1/books')).toBe(true);
    expect(isAuthorizedApiUrl('http://localhost:8080/api/v1')).toBe(true);
  });

  it('should reject a different path prefix', () => {
    expect(isAuthorizedApiUrl('http://localhost:8080/api/v10/books')).toBe(false);
    expect(isAuthorizedApiUrl('http://localhost:8080/other')).toBe(false);
  });

  it('should reject path traversal outside the API prefix', () => {
    expect(isAuthorizedApiUrl('http://localhost:8080/api/v1/../admin')).toBe(false);
  });

  it('should reject look-alike domains, ports and schemes', () => {
    expect(isAuthorizedApiUrl('http://localhost:8080.evil.com/api/v1')).toBe(false);
    expect(isAuthorizedApiUrl('http://localhost:80800/api/v1')).toBe(false);
    expect(isAuthorizedApiUrl('https://localhost:8080/api/v1')).toBe(false);
    expect(isAuthorizedApiUrl('http://evil.com/http://localhost:8080/api/v1')).toBe(false);
    expect(isAuthorizedApiUrl('http://localhost:8080@evil.com/api/v1')).toBe(false);
  });

  it('should reject external providers', () => {
    expect(isAuthorizedApiUrl('https://openlibrary.org/search.json?q=x')).toBe(false);
    expect(isAuthorizedApiUrl(
      'https://cognito-idp.us-east-1.amazonaws.com/us-east-1_5Vo9JMDPv/.well-known/openid-configuration'
    )).toBe(false);
  });

  it('should reject relative URLs that resolve to another origin', () => {
    expect(isAuthorizedApiUrl('/api/v1/books')).toBe(false);
  });

});

describe('authInterceptor', () => {

  let http: HttpClient;
  let httpTesting: HttpTestingController;
  let router: Router;

  let authServiceMock: {
    getAccessToken: ReturnType<typeof vi.fn>;
    getIdToken: ReturnType<typeof vi.fn>;
    clearLocalSession: ReturnType<typeof vi.fn>;
  };

  const validToken = createJwtToken({
    token_use: 'access',
    exp: Math.floor(Date.now() / 1000) + 3600
  });

  beforeEach(() => {

    authServiceMock = {
      getAccessToken: vi.fn().mockReturnValue(of(validToken)),
      getIdToken: vi.fn().mockReturnValue(of('mock-id-token')),
      clearLocalSession: vi.fn()
    };

    TestBed.configureTestingModule({
      providers: [
        provideRouter([]),
        provideHttpClient(withInterceptors([authInterceptor])),
        provideHttpClientTesting(),
        {
          provide: AuthService,
          useValue: authServiceMock
        }
      ]
    });

    http = TestBed.inject(HttpClient);
    httpTesting = TestBed.inject(HttpTestingController);
    router = TestBed.inject(Router);

    vi.spyOn(router, 'navigate').mockResolvedValue(true);

  });

  afterEach(() => {
    httpTesting.verify();
  });

  it('should attach the access token to the authorized API', async () => {
    const response = firstValueFrom(http.get(API_URL));

    const req = httpTesting.expectOne(API_URL);

    expect(req.request.headers.get('Authorization'))
      .toBe(`Bearer ${validToken}`);

    req.flush({});
    await response;
  });

  it('should never use the ID token', async () => {
    const response = firstValueFrom(http.get(API_URL));

    httpTesting.expectOne(API_URL).flush({});
    await response;

    expect(authServiceMock.getIdToken).not.toHaveBeenCalled();
  });

  it('should not attach the token to Open Library', async () => {
    const url = 'https://openlibrary.org/search.json?q=tolkien';
    const response = firstValueFrom(http.get(url));

    const req = httpTesting.expectOne(url);

    expect(req.request.headers.has('Authorization')).toBe(false);
    expect(authServiceMock.getAccessToken).not.toHaveBeenCalled();

    req.flush({});
    await response;
  });

  it('should not attach the token to Cognito', async () => {
    const url = 'https://us-east-15vo9jmdpv.auth.us-east-1.amazoncognito.com/oauth2/token';
    const response = firstValueFrom(http.get(url));

    const req = httpTesting.expectOne(url);

    expect(req.request.headers.has('Authorization')).toBe(false);

    req.flush({});
    await response;
  });

  it('should not attach the token to a look-alike domain', async () => {
    const url = 'http://localhost:8080.evil.com/api/v1/books';
    const response = firstValueFrom(http.get(url));

    const req = httpTesting.expectOne(url);

    expect(req.request.headers.has('Authorization')).toBe(false);

    req.flush({});
    await response;
  });

  it('should send the request without token when no token exists', async () => {
    authServiceMock.getAccessToken.mockReturnValue(of(''));

    const response = firstValueFrom(http.get(API_URL));

    const req = httpTesting.expectOne(API_URL);

    expect(req.request.headers.has('Authorization')).toBe(false);

    req.flush({});
    await response;
  });

  it('should not attach an expired access token', async () => {
    authServiceMock.getAccessToken.mockReturnValue(of(createJwtToken({
      exp: Math.floor(Date.now() / 1000) - 60
    })));

    const response = firstValueFrom(http.get(API_URL));

    const req = httpTesting.expectOne(API_URL);

    expect(req.request.headers.has('Authorization')).toBe(false);

    req.flush({});
    await response;
  });

  it('should send the request without token when token retrieval fails', async () => {
    authServiceMock.getAccessToken.mockReturnValue(
      throwError(() => new Error('Storage error'))
    );

    const response = firstValueFrom(http.get(API_URL));

    const req = httpTesting.expectOne(API_URL);

    expect(req.request.headers.has('Authorization')).toBe(false);

    req.flush({});
    await response;
  });

  it('should not overwrite an existing Authorization header', async () => {
    const response = firstValueFrom(http.get(API_URL, {
      headers: { Authorization: 'Bearer existing' }
    }));

    const req = httpTesting.expectOne(API_URL);

    expect(req.request.headers.get('Authorization')).toBe('Bearer existing');

    req.flush({});
    await response;
  });

  it('should clear the local session on 401 without retrying', async () => {
    const response = firstValueFrom(http.get(API_URL));

    httpTesting.expectOne(API_URL).flush(null, {
      status: 401,
      statusText: 'Unauthorized'
    });

    const error = await response.catch((e: unknown) => e);

    expect(error).toBeInstanceOf(HttpErrorResponse);
    expect((error as HttpErrorResponse).status).toBe(401);
    expect(authServiceMock.clearLocalSession).toHaveBeenCalledTimes(1);
    expect(router.navigate).toHaveBeenCalledWith(['/']);

    httpTesting.expectNone(API_URL);
  });

  it('should redirect to forbidden page on 403 without retrying', async () => {
    const response = firstValueFrom(http.get(API_URL));

    httpTesting.expectOne(API_URL).flush(null, {
      status: 403,
      statusText: 'Forbidden'
    });

    const error = await response.catch((e: unknown) => e);

    expect((error as HttpErrorResponse).status).toBe(403);
    expect(authServiceMock.clearLocalSession).not.toHaveBeenCalled();
    expect(router.navigate).toHaveBeenCalledWith(['/forbidden']);

    httpTesting.expectNone(API_URL);
  });

  it('should propagate other errors without session changes', async () => {
    const response = firstValueFrom(http.get(API_URL));

    httpTesting.expectOne(API_URL).flush(null, {
      status: 500,
      statusText: 'Server Error'
    });

    const error = await response.catch((e: unknown) => e);

    expect((error as HttpErrorResponse).status).toBe(500);
    expect(authServiceMock.clearLocalSession).not.toHaveBeenCalled();
    expect(router.navigate).not.toHaveBeenCalled();
  });

});

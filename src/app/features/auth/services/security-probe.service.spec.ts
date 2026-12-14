import { TestBed } from '@angular/core/testing';
import {
  provideHttpClient,
  withInterceptors
} from '@angular/common/http';
import {
  HttpTestingController,
  provideHttpClientTesting
} from '@angular/common/http/testing';
import { provideRouter, Router } from '@angular/router';
import { firstValueFrom, of } from 'rxjs';
import {
  afterEach,
  describe,
  expect,
  it,
  vi
} from 'vitest';

import { AuthService } from '../../../core/auth/auth.service';
import { authInterceptor } from '../../../core/interceptors/auth.interceptor';
import { SecurityProbeService } from './security-probe.service';

const ME_URL = 'http://localhost:8080/api/v1/security/me';
const ADMIN_URL = 'http://localhost:8080/api/v1/security/admin';

function createJwtToken(payload: object): string {
  const encode = (value: object): string =>
    btoa(JSON.stringify(value))
      .replace(/=/g, '')
      .replace(/\+/g, '-')
      .replace(/\//g, '_');

  return `${encode({ alg: 'none', typ: 'JWT' })}.${encode(payload)}.signature`;
}

describe('SecurityProbeService', () => {

  let service: SecurityProbeService;
  let httpTesting: HttpTestingController;

  function setup(withAuthInterceptor: boolean, token = ''): void {

    TestBed.configureTestingModule({
      providers: [
        provideRouter([]),
        provideHttpClient(
          withInterceptors(withAuthInterceptor ? [authInterceptor] : [])
        ),
        provideHttpClientTesting(),
        {
          provide: AuthService,
          useValue: {
            getAccessToken: vi.fn().mockReturnValue(of(token)),
            clearLocalSession: vi.fn()
          }
        }
      ]
    });

    service = TestBed.inject(SecurityProbeService);
    httpTesting = TestBed.inject(HttpTestingController);

    vi.spyOn(TestBed.inject(Router), 'navigate').mockResolvedValue(true);
  }

  afterEach(() => {
    httpTesting.verify();
  });

  it('should call the centralized /me URL without setting Authorization itself', async () => {
    setup(false);

    const result = firstValueFrom(service.probeMe());

    const req = httpTesting.expectOne(ME_URL);

    expect(req.request.method).toBe('GET');
    expect(req.request.headers.has('Authorization')).toBe(false);

    req.flush({ subject: 'user-1', roles: ['READER'], scopes: ['gobook-api/access'] });

    expect(await result).toEqual({
      status: 200,
      subject: 'user-1',
      roles: ['READER'],
      scopes: ['gobook-api/access']
    });
  });

  it('should let the auth interceptor attach the access token', async () => {
    const token = createJwtToken({ exp: Math.floor(Date.now() / 1000) + 3600 });
    setup(true, token);

    const result = firstValueFrom(service.probeAdmin());

    const req = httpTesting.expectOne(ADMIN_URL);

    expect(req.request.headers.get('Authorization')).toBe(`Bearer ${token}`);

    req.flush({ message: 'Administrative access granted', subject: 'admin-1' });

    expect(await result).toEqual({ status: 200, subject: 'admin-1' });
  });

  it('should only expose subject, roles and scopes from the body', async () => {
    setup(false);

    const result = firstValueFrom(service.probeMe());

    httpTesting.expectOne(ME_URL).flush({
      subject: 'user-1',
      accessToken: 'must-not-be-exposed',
      roles: ['READER', 42],
      scopes: 'not-an-array'
    });

    const probe = await result;

    expect(probe).toEqual({ status: 200, subject: 'user-1', roles: ['READER'] });
    expect(JSON.stringify(probe)).not.toContain('must-not-be-exposed');
  });

  it('should return only the status on 401', async () => {
    setup(false);

    const result = firstValueFrom(service.probeMe());

    httpTesting.expectOne(ME_URL).flush(null, { status: 401, statusText: 'Unauthorized' });

    expect(await result).toEqual({ status: 401 });
  });

  it('should return only the status on 403', async () => {
    setup(false);

    const result = firstValueFrom(service.probeAdmin());

    httpTesting.expectOne(ADMIN_URL).flush(null, { status: 403, statusText: 'Forbidden' });

    expect(await result).toEqual({ status: 403 });
  });

  it('should return status 0 when the API is unreachable', async () => {
    setup(false);

    const result = firstValueFrom(service.probeMe());

    httpTesting.expectOne(ME_URL).error(new ProgressEvent('error'));

    expect(await result).toEqual({ status: 0 });
  });

});

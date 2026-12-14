import { describe, expect, it } from 'vitest';

import { decodeJwt, JwtPayload } from './jwt.utils';

describe('decodeJwt', () => {

  function encodeBase64Url(value: string): string {

    const bytes = new TextEncoder().encode(value);

    const binary = Array.from(
      bytes,
      byte => String.fromCharCode(byte)
    ).join('');

    return btoa(binary)
      .replace(/\+/g, '-')
      .replace(/\//g, '_')
      .replace(/=+$/, '');

  }

  function createMockJwt(payload: unknown): string {

    const header = encodeBase64Url(
      JSON.stringify({
        alg: 'RS256',
        typ: 'JWT'
      })
    );

    const body = encodeBase64Url(
      JSON.stringify(payload)
    );

    return `${header}.${body}.mock-signature`;

  }

  it('should decode a READER access token', () => {

    const payload: JwtPayload = {
      sub: 'mock-reader-id',
      token_use: 'access',
      'cognito:groups': ['READER'],
      scope: 'openid email gobook-api/access'
    };

    const token = createMockJwt(payload);

    expect(decodeJwt(token)).toEqual(payload);

  });

  it('should decode an ADMIN access token', () => {

    const payload: JwtPayload = {
      sub: 'mock-admin-id',
      token_use: 'access',
      'cognito:groups': ['ADMIN']
    };

    const token = createMockJwt(payload);

    expect(decodeJwt(token)).toEqual(payload);

  });

  it('should decode UTF-8 characters', () => {

    const payload = {
      name: 'José Muñoz'
    };

    expect(decodeJwt(createMockJwt(payload)))
      .toEqual(payload);

  });

  it('should return null for an empty token', () => {

    expect(decodeJwt('')).toBeNull();

  });

  it('should return null for an invalid JWT structure', () => {

    expect(decodeJwt('invalid.token')).toBeNull();

  });

  it('should return null for an invalid Base64 payload', () => {

    expect(decodeJwt('header.%%%.signature'))
      .toBeNull();

  });

  it('should return null for an invalid JSON payload', () => {

    const payload = encodeBase64Url('invalid-json');

    expect(decodeJwt(`header.${payload}.signature`))
      .toBeNull();

  });

  it('should return null for an array payload', () => {

    expect(decodeJwt(createMockJwt(['READER'])))
      .toBeNull();

  });

  it('should return null for a null payload', () => {

    expect(decodeJwt(createMockJwt(null)))
      .toBeNull();

  });

});

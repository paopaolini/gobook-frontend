export interface JwtPayload {

  sub?: string;

  iss?: string;

  aud?: string | string[];

  client_id?: string;

  token_use?: 'access' | 'id';

  scope?: string;

  'cognito:groups'?: string[];

  exp?: number;

  iat?: number;

}

/**
 * Indica si el claim exp del payload ya no está vigente.
 *
 * Un payload nulo o sin un exp numérico válido se considera expirado
 * (denegación por defecto). Esta comprobación solo sirve para la
 * experiencia de usuario: no reemplaza la validación del backend.
 */
export function isTokenExpired(
  payload: JwtPayload | null,
  nowInSeconds: number = Math.floor(Date.now() / 1000)
): boolean {

  const exp = payload?.exp;

  if (typeof exp !== 'number' || !Number.isFinite(exp)) {
    return true;
  }

  return exp <= nowInSeconds;

}

export function decodeJwt(token: string): JwtPayload | null {

  try {

    const parts = token.split('.');

    if (parts.length !== 3 || parts.some(part => !part)) {
      return null;
    }

    const base64Url = parts[1];

    const base64 = base64Url
      .replace(/-/g, '+')
      .replace(/_/g, '/');

    const paddedBase64 = base64.padEnd(
      Math.ceil(base64.length / 4) * 4,
      '='
    );

    const bytes = Uint8Array.from(
      atob(paddedBase64),
      character => character.charCodeAt(0)
    );

    const json = new TextDecoder('utf-8', {
      fatal: true
    }).decode(bytes);

    const payload: unknown = JSON.parse(json);

    if (
      typeof payload !== 'object' ||
      payload === null ||
      Array.isArray(payload)
    ) {
      return null;
    }

    return payload as JwtPayload;

  } catch {

    return null;

  }

}

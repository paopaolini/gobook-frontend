/**
 * Destino autorizado para recibir el Access Token de goBook.
 *
 * ENTORNO LOCAL: apunta al BFF ejecutado en localhost.
 * La URL de AWS API Gateway todavía no existe; se configurará en el
 * Sprint 8 cuando el recurso real esté creado. No inventar URLs cloud.
 */
export interface ApiConfig {
  /** Origen exacto (esquema + host + puerto). */
  readonly apiOrigin: string;

  /** Prefijo de ruta versionado de la API pública. */
  readonly apiPathPrefix: string;
}

export const apiConfig: ApiConfig = {
  apiOrigin: 'http://localhost:8080',
  apiPathPrefix: '/api/v1'
};

/** Scope personalizado requerido por la API de goBook. */
export const requiredApiScope = 'gobook-api/access';

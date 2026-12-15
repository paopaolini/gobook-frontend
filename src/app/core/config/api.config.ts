import { environment } from '../../../environments/environment';

/**
 * Destino autorizado para recibir el Access Token de goBook.
 *
 * El origen proviene del entorno: localhost (BFF local) o la URL de AWS
 * API Gateway (configuración "aws"). El interceptor solo adjunta el token
 * a este origen exacto.
 */
export interface ApiConfig {
  /** Origen exacto (esquema + host + puerto). */
  readonly apiOrigin: string;

  /** Prefijo de ruta versionado de la API pública. */
  readonly apiPathPrefix: string;
}

export const apiConfig: ApiConfig = {
  apiOrigin: environment.apiOrigin,
  apiPathPrefix: '/api/v1'
};

/** Scope personalizado requerido por la API de goBook. */
export const requiredApiScope = 'gobook-api/access';

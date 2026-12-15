/**
 * Entorno AWS (Sprint 8). CloudFront está denegado en Learner Lab: Angular y
 * la API se publican bajo el MISMO origen de API Gateway (stage $default).
 * Por eso ambos orígenes se toman del origen real de la página en tiempo de
 * ejecución: no se escriben URLs inventadas y el interceptor sigue adjuntando
 * el token solo a ese origen exacto.
 */
const origin = globalThis.location?.origin ?? '';

export const environment = {
  apiOrigin: origin,
  appOrigin: origin
};

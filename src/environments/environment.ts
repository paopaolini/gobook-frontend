/**
 * Entorno LOCAL (por defecto): BFF en localhost y Cognito con redirección a
 * localhost:4200. El despliegue AWS reemplaza este archivo por
 * environment.aws.ts mediante la configuración "aws" de angular.json.
 */
export const environment = {
  apiOrigin: 'http://localhost:8080',
  appOrigin: 'http://localhost:4200'
};

import {
  OpenIdConfiguration,
  LogLevel
} from 'angular-auth-oidc-client';

import { environment } from '../../../environments/environment';

export const authConfig: OpenIdConfiguration = {
  authority:
    'https://cognito-idp.us-east-1.amazonaws.com/us-east-1_5Vo9JMDPv',

  clientId: '586kqttl994quncafn3evdtb85',

  // Local: http://localhost:4200; AWS: dominio de CloudFront (environment.aws.ts).
  redirectUrl: environment.appOrigin,

  postLogoutRedirectUri: environment.appOrigin,

  responseType: 'code',

  scope: 'openid email gobook-api/access',

  silentRenew: false,

  logLevel: LogLevel.Warn
};
export const cognitoDomain =
  'https://us-east-15vo9jmdpv.auth.us-east-1.amazoncognito.com';

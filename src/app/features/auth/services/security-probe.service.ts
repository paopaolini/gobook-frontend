import { Injectable, inject } from '@angular/core';
import {
  HttpClient,
  HttpErrorResponse,
  HttpResponse
} from '@angular/common/http';
import { Observable, catchError, map, of } from 'rxjs';

import { apiConfig } from '../../../core/config/api.config';

/** Resultado visible de una prueba de API. Nunca contiene tokens. */
export interface ProbeResult {
  status: number;
  subject?: string;
  roles?: string[];
  scopes?: string[];
}

/**
 * Servicio TEMPORAL para verificar la integración Angular -> BFF.
 *
 * Usa HttpClient y la URL centralizada; el Access Token lo adjunta
 * exclusivamente el authInterceptor. Este servicio no lee ni envía tokens.
 */
@Injectable({
  providedIn: 'root'
})
export class SecurityProbeService {

  private readonly http = inject(HttpClient);

  private readonly baseUrl =
    `${apiConfig.apiOrigin}${apiConfig.apiPathPrefix}/security`;

  probeMe(): Observable<ProbeResult> {
    return this.probe(`${this.baseUrl}/me`);
  }

  probeAdmin(): Observable<ProbeResult> {
    return this.probe(`${this.baseUrl}/admin`);
  }

  private probe(url: string): Observable<ProbeResult> {
    return this.http.get<unknown>(url, { observe: 'response' }).pipe(
      map(response => toProbeResult(response)),
      catchError((error: unknown) =>
        of({
          status: error instanceof HttpErrorResponse ? error.status : 0
        })
      )
    );
  }
}

function toProbeResult(response: HttpResponse<unknown>): ProbeResult {

  const result: ProbeResult = { status: response.status };
  const body = response.body;

  if (typeof body !== 'object' || body === null) {
    return result;
  }

  const record = body as Record<string, unknown>;

  if (typeof record['subject'] === 'string') {
    result.subject = record['subject'];
  }

  const roles = toStringArray(record['roles']);
  if (roles) {
    result.roles = roles;
  }

  const scopes = toStringArray(record['scopes']);
  if (scopes) {
    result.scopes = scopes;
  }

  return result;
}

function toStringArray(value: unknown): string[] | undefined {
  return Array.isArray(value)
    ? value.filter((item): item is string => typeof item === 'string')
    : undefined;
}

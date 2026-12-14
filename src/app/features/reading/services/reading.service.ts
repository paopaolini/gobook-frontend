import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpErrorResponse, HttpParams } from '@angular/common/http';
import { Observable, from, mergeMap, toArray } from 'rxjs';

import { apiConfig } from '../../../core/config/api.config';
import { PageResponse } from '../../catalog/models/catalog.models';

export const READING_STATUSES = ['WANT_TO_READ', 'READING', 'COMPLETED', 'PAUSED', 'ABANDONED'] as const;
export type ReadingStatus = (typeof READING_STATUSES)[number];

export const STATUS_LABELS: Record<ReadingStatus, string> = {
  WANT_TO_READ: 'Quiero leer',
  READING: 'Leyendo',
  COMPLETED: 'Leído',
  PAUSED: 'En pausa',
  ABANDONED: 'Abandonado'
};

export interface Profile {
  id: string;
  username: string;
  biography: string | null;
  favoriteGenreIds: string[];
  createdAt: string;
  updatedAt: string;
}

export interface LibraryEntry {
  id: string;
  bookId: string;
  editionId: string | null;
  status: ReadingStatus;
  addedAt: string;
  updatedAt: string;
  completedAt: string | null;
}

export interface Review {
  id: string;
  bookId: string;
  username: string | null;
  content: string;
  rating: number;
  mine: boolean;
  createdAt: string;
  updatedAt: string;
}

/** Máximo de solicitudes simultáneas al consultar títulos de la biblioteca (DT registrada). */
export const TITLE_LOOKUP_CONCURRENCY = 4;

/**
 * Perfil (API-001 a API-004), biblioteca (API-010 a API-012), reseñas
 * (API-013 a API-016) y administración (API-017 a API-020) vía BFF.
 * El Access Token lo agrega authInterceptor; nunca se envía userId.
 */
@Injectable({ providedIn: 'root' })
export class ReadingService {

  private readonly http = inject(HttpClient);
  private readonly baseUrl = `${apiConfig.apiOrigin}${apiConfig.apiPathPrefix}`;

  // ---------- Perfil ----------
  getProfile(): Observable<Profile> {
    return this.http.get<Profile>(`${this.baseUrl}/me/profile`);
  }

  createProfile(username: string, biography: string): Observable<Profile> {
    return this.http.post<Profile>(`${this.baseUrl}/me/profile`, { username, biography });
  }

  updateProfile(username: string, biography: string): Observable<Profile> {
    return this.http.patch<Profile>(`${this.baseUrl}/me/profile`, { username, biography });
  }

  updateGenres(genreIds: string[]): Observable<Profile> {
    return this.http.put<Profile>(`${this.baseUrl}/me/genres`, { genreIds });
  }

  // ---------- Biblioteca ----------
  getLibrary(status: string, page = 0, size = 20): Observable<PageResponse<LibraryEntry>> {
    let params = new HttpParams().set('page', page).set('size', size);
    if (status) {
      params = params.set('status', status);
    }
    return this.http.get<PageResponse<LibraryEntry>>(`${this.baseUrl}/me/library`, { params });
  }

  addToLibrary(bookId: string, status: ReadingStatus = 'WANT_TO_READ'): Observable<LibraryEntry> {
    return this.http.post<LibraryEntry>(`${this.baseUrl}/me/library`, { bookId, editionId: null, status });
  }

  updateStatus(entryId: string, status: ReadingStatus): Observable<LibraryEntry> {
    return this.http.patch<LibraryEntry>(`${this.baseUrl}/me/library/${encodeURIComponent(entryId)}`, { status });
  }

  /** Títulos de una página de la biblioteca con concurrencia limitada. */
  lookupTitles<T>(ids: string[], fetch: (id: string) => Observable<T>): Observable<T[]> {
    return from(ids).pipe(mergeMap(id => fetch(id), TITLE_LOOKUP_CONCURRENCY), toArray());
  }

  // ---------- Reseñas ----------
  getReviews(bookId: string, page = 0, size = 20): Observable<PageResponse<Review>> {
    const params = new HttpParams().set('page', page).set('size', size);
    return this.http.get<PageResponse<Review>>(`${this.baseUrl}/books/${encodeURIComponent(bookId)}/reviews`, { params });
  }

  createReview(bookId: string, content: string, rating: number): Observable<Review> {
    return this.http.post<Review>(`${this.baseUrl}/books/${encodeURIComponent(bookId)}/reviews`, { content, rating });
  }

  updateReview(reviewId: string, content: string, rating: number): Observable<Review> {
    return this.http.patch<Review>(`${this.baseUrl}/reviews/${encodeURIComponent(reviewId)}`, { content, rating });
  }

  deleteReview(reviewId: string): Observable<void> {
    return this.http.delete<void>(`${this.baseUrl}/reviews/${encodeURIComponent(reviewId)}`);
  }

  // ---------- Administración ----------
  adminImport(externalId: string): Observable<{ bookId: string; created: boolean }> {
    return this.http.post<{ bookId: string; created: boolean }>(`${this.baseUrl}/admin/books/import`,
      { provider: 'OPEN_LIBRARY', externalId });
  }

  adminUpdateBook(bookId: string, changes: Record<string, unknown>): Observable<unknown> {
    return this.http.patch(`${this.baseUrl}/admin/books/${encodeURIComponent(bookId)}`, changes);
  }

  adminCreateGenre(name: string, description: string): Observable<unknown> {
    return this.http.post(`${this.baseUrl}/admin/genres`, { name, description });
  }

  adminUpdateGenre(genreId: string, changes: Record<string, unknown>): Observable<unknown> {
    return this.http.patch(`${this.baseUrl}/admin/genres/${encodeURIComponent(genreId)}`, changes);
  }
}

/** Mensaje en español para errores de perfil, biblioteca, reseñas y administración. */
export function readingErrorMessage(error: unknown): string {
  if (!(error instanceof HttpErrorResponse)) {
    return 'Ocurrió un error inesperado.';
  }
  const code = (error.error as { code?: string } | null)?.code;
  switch (code) {
    case 'USERNAME_ALREADY_EXISTS': return 'El nombre de usuario ya está en uso.';
    case 'PROFILE_ALREADY_EXISTS': return 'Ya tienes un perfil.';
    case 'LIBRARY_ENTRY_ALREADY_EXISTS': return 'El libro ya está en tu biblioteca.';
    case 'REVIEW_ALREADY_EXISTS': return 'Ya publicaste una reseña para este libro.';
    case 'GENRE_ALREADY_EXISTS': return 'El género ya existe.';
    case 'USER_NOT_ACTIVE': return 'Tu cuenta no está activa.';
  }
  switch (error.status) {
    case 400: return 'Los datos enviados no son válidos.';
    case 403: return 'No tienes permisos para esta operación.';
    case 404: return 'El recurso no existe.';
    case 409: return 'El recurso ya existe.';
    case 0: return 'No se pudo conectar con el servidor.';
    case 502: case 503: case 504: return 'El servicio no está disponible en este momento. Inténtalo más tarde.';
    default: return 'Ocurrió un error inesperado.';
  }
}

import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpErrorResponse, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';

import { apiConfig } from '../../../core/config/api.config';
import {
  Book,
  BookDetail,
  BookSearchResponse,
  Genre,
  PageResponse,
  ResolveBookResponse
} from '../models/catalog.models';

/**
 * Cliente del catálogo a través del BFF (API-005 a API-009).
 *
 * Usa la URL centralizada; el Access Token lo adjunta exclusivamente el
 * authInterceptor. Angular nunca consulta Open Library directamente.
 */
@Injectable({
  providedIn: 'root'
})
export class CatalogService {

  private readonly http = inject(HttpClient);

  private readonly baseUrl = `${apiConfig.apiOrigin}${apiConfig.apiPathPrefix}`;

  listBooks(genreId: string | null, page: number, size = 20): Observable<PageResponse<Book>> {
    let params = new HttpParams().set('page', page).set('size', size);
    if (genreId) {
      params = params.set('genreId', genreId);
    }
    return this.http.get<PageResponse<Book>>(`${this.baseUrl}/books`, { params });
  }

  listGenres(): Observable<Genre[]> {
    return this.http.get<Genre[]>(`${this.baseUrl}/genres`);
  }

  getBook(id: string): Observable<BookDetail> {
    return this.http.get<BookDetail>(`${this.baseUrl}/books/${encodeURIComponent(id)}`);
  }

  search(title: string, author: string, page: number, size = 10): Observable<BookSearchResponse> {
    let params = new HttpParams().set('page', page).set('size', size);
    if (title.trim()) {
      params = params.set('title', title.trim());
    }
    if (author.trim()) {
      params = params.set('author', author.trim());
    }
    return this.http.get<BookSearchResponse>(`${this.baseUrl}/books/search`, { params });
  }

  resolve(externalId: string): Observable<ResolveBookResponse> {
    return this.http.post<ResolveBookResponse>(`${this.baseUrl}/books/resolve`, {
      provider: 'OPEN_LIBRARY',
      externalId
    });
  }
}

/** Mensaje en español para errores HTTP del catálogo (sin detalles internos). */
export function catalogErrorMessage(error: unknown): string {
  const status = error instanceof HttpErrorResponse ? error.status : 0;
  switch (status) {
    case 400:
      return 'La solicitud no es válida.';
    case 404:
      return 'El libro no existe o no está disponible.';
    case 503:
    case 504:
      return 'El servicio no está disponible en este momento. Inténtalo más tarde.';
    case 0:
      return 'No se pudo conectar con el servidor.';
    default:
      return 'Ocurrió un error inesperado.';
  }
}

/**
 * Texto de valoración. Distingue un libro sin reseñas (ratingAvailable true,
 * reviewCount 0) de una valoración no disponible por fallo de Reading Service.
 */
export function ratingText(
  book: Pick<BookDetail, 'averageRating' | 'reviewCount'> & { ratingAvailable?: boolean }
): string {
  if (book.ratingAvailable === true && (book.reviewCount === 0 || book.averageRating === null)) {
    return 'Sin reseñas todavía';
  }
  return book.averageRating === null
    ? 'Valoración no disponible'
    : `${book.averageRating.toFixed(1)} / 5 (${book.reviewCount} reseñas)`;
}

export function authorNames(authors: { name: string }[]): string {
  return authors.length ? authors.map(author => author.name).join(', ') : 'Autor desconocido';
}

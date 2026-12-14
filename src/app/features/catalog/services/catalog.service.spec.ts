import { TestBed } from '@angular/core/testing';
import { HttpErrorResponse, provideHttpClient } from '@angular/common/http';
import {
  HttpTestingController,
  provideHttpClientTesting
} from '@angular/common/http/testing';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';

import {
  CatalogService,
  authorNames,
  catalogErrorMessage,
  ratingText
} from './catalog.service';

const API = 'http://localhost:8080/api/v1';

describe('CatalogService', () => {

  let service: CatalogService;
  let httpTesting: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()]
    });
    service = TestBed.inject(CatalogService);
    httpTesting = TestBed.inject(HttpTestingController);
  });

  afterEach(() => httpTesting.verify());

  it('lists books through the centralized BFF URL with pagination and genre', () => {
    service.listBooks('g-1', 2).subscribe();

    const request = httpTesting.expectOne(
      r => r.url === `${API}/books` && r.params.get('genreId') === 'g-1' && r.params.get('page') === '2'
    );
    expect(request.request.method).toBe('GET');
    // El servicio nunca adjunta el token; lo hace solo el interceptor.
    expect(request.request.headers.has('Authorization')).toBe(false);
    request.flush({ content: [], page: 2, size: 20, totalElements: 0, totalPages: 0 });
  });

  it('omits the genre filter when none is selected', () => {
    service.listBooks(null, 0).subscribe();

    const request = httpTesting.expectOne(r => r.url === `${API}/books`);
    expect(request.request.params.has('genreId')).toBe(false);
    request.flush({ content: [], page: 0, size: 20, totalElements: 0, totalPages: 0 });
  });

  it('searches by trimmed title and author', () => {
    service.search('  Dune ', '', 0).subscribe();

    const request = httpTesting.expectOne(r => r.url === `${API}/books/search`);
    expect(request.request.params.get('title')).toBe('Dune');
    expect(request.request.params.has('author')).toBe(false);
    request.flush({});
  });

  it('resolves an Open Library work through the BFF, never directly', () => {
    service.resolve('/works/OL45883W').subscribe();

    const request = httpTesting.expectOne(`${API}/books/resolve`);
    expect(request.request.method).toBe('POST');
    expect(request.request.body).toEqual({ provider: 'OPEN_LIBRARY', externalId: '/works/OL45883W' });
    request.flush({ bookId: 'b-1', provider: 'OPEN_LIBRARY', externalId: '/works/OL45883W', created: true });
  });

  it('encodes the book identifier in the detail URL', () => {
    service.getBook('a/b').subscribe();

    httpTesting.expectOne(`${API}/books/a%2Fb`).flush({});
  });

  it('maps errors to user messages without internal details', () => {
    expect(catalogErrorMessage(new HttpErrorResponse({ status: 404 }))).toContain('no existe');
    expect(catalogErrorMessage(new HttpErrorResponse({ status: 503 }))).toContain('no está disponible');
    expect(catalogErrorMessage(new HttpErrorResponse({ status: 0 }))).toContain('conectar');
  });

  it('shows "Valoración no disponible" while there are no real ratings', () => {
    expect(ratingText({ averageRating: null, reviewCount: 0 })).toBe('Valoración no disponible');
    expect(ratingText({ averageRating: 4.5, reviewCount: 2 })).toBe('4.5 / 5 (2 reseñas)');
  });

  it('formats author names without inventing data', () => {
    expect(authorNames([{ name: 'Frank Herbert' }])).toBe('Frank Herbert');
    expect(authorNames([])).toBe('Autor desconocido');
  });
});

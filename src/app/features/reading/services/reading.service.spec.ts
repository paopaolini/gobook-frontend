import { TestBed } from '@angular/core/testing';
import { HttpErrorResponse, provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { Observable, Subject } from 'rxjs';

import { ReadingService, TITLE_LOOKUP_CONCURRENCY, readingErrorMessage } from './reading.service';
import { ratingText } from '../../catalog/services/catalog.service';

const API = 'http://localhost:8080/api/v1';

describe('ReadingService', () => {
  let service: ReadingService;
  let http: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({ providers: [provideHttpClient(), provideHttpClientTesting()] });
    service = TestBed.inject(ReadingService);
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => http.verify());

  it('creates the profile without sending any user identifier', () => {
    service.createProfile('lector_1', 'Bio').subscribe();
    const req = http.expectOne(`${API}/me/profile`);
    expect(req.request.method).toBe('POST');
    expect(req.request.body).toEqual({ username: 'lector_1', biography: 'Bio' });
    req.flush({});
  });

  it('adds a book to the library with a null edition', () => {
    service.addToLibrary('book-1').subscribe();
    const req = http.expectOne(`${API}/me/library`);
    expect(req.request.body).toEqual({ bookId: 'book-1', editionId: null, status: 'WANT_TO_READ' });
    req.flush({});
  });

  it('filters the library by status', () => {
    service.getLibrary('COMPLETED').subscribe();
    const req = http.expectOne(r => r.url === `${API}/me/library`);
    expect(req.request.params.get('status')).toBe('COMPLETED');
    req.flush({ content: [] });
  });

  it('updates, edits and deletes with encoded identifiers', () => {
    service.updateStatus('e/1', 'READING').subscribe();
    http.expectOne(`${API}/me/library/e%2F1`).flush({});
    service.updateReview('r1', 'Texto', 4).subscribe();
    expect(http.expectOne(`${API}/reviews/r1`).request.method).toBe('PATCH');
    service.deleteReview('r1').subscribe();
    expect(http.expectOne(`${API}/reviews/r1`).request.method).toBe('DELETE');
  });

  it('uses admin endpoints for import and genres', () => {
    service.adminImport('/works/OL1W').subscribe();
    expect(http.expectOne(`${API}/admin/books/import`).request.body)
      .toEqual({ provider: 'OPEN_LIBRARY', externalId: '/works/OL1W' });
    service.adminUpdateGenre('g1', { status: 'INACTIVE' }).subscribe();
    expect(http.expectOne(`${API}/admin/genres/g1`).request.method).toBe('PATCH');
  });

  it('limits concurrency when looking up library titles', () => {
    let active = 0;
    let maxActive = 0;
    const subjects: Subject<string>[] = [];
    const fetch = (id: string): Observable<string> => {
      const subject = new Subject<string>();
      subjects.push(subject);
      active++;
      maxActive = Math.max(maxActive, active);
      return new Observable<string>(observer => {
        const sub = subject.subscribe(observer);
        return () => { active--; sub.unsubscribe(); };
      });
    };
    const ids = Array.from({ length: 10 }, (_, i) => `b${i}`);
    let result: string[] = [];
    service.lookupTitles(ids, fetch).subscribe(values => (result = values));

    expect(maxActive).toBe(TITLE_LOOKUP_CONCURRENCY);
    for (let i = 0; i < subjects.length; i++) {
      subjects[i].next(`t${i}`);
      subjects[i].complete();
    }
    expect(result.length).toBe(10);
  });

  it('maps domain error codes to Spanish messages', () => {
    const conflict = new HttpErrorResponse({ status: 409, error: { code: 'REVIEW_ALREADY_EXISTS' } });
    expect(readingErrorMessage(conflict)).toBe('Ya publicaste una reseña para este libro.');
    expect(readingErrorMessage(new HttpErrorResponse({ status: 403 }))).toBe('No tienes permisos para esta operación.');
  });

  it('distinguishes a book without reviews from an unavailable rating', () => {
    expect(ratingText({ averageRating: null, reviewCount: 0, ratingAvailable: true })).toBe('Sin reseñas todavía');
    expect(ratingText({ averageRating: null, reviewCount: null, ratingAvailable: false })).toBe('Valoración no disponible');
    expect(ratingText({ averageRating: 4, reviewCount: 1, ratingAvailable: true })).toBe('4.0 / 5 (1 reseñas)');
  });
});

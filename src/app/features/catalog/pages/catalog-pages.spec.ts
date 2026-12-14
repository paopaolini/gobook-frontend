import { TestBed } from '@angular/core/testing';
import { provideRouter, Router, convertToParamMap, ActivatedRoute } from '@angular/router';
import { of, throwError } from 'rxjs';
import { HttpErrorResponse } from '@angular/common/http';
import { describe, expect, it, vi } from 'vitest';

import { CatalogService } from '../services/catalog.service';
import { BookDetail } from './book-detail/book-detail';
import { BookSearch } from './book-search/book-search';
import { BookList } from './book-list/book-list';
import { BookDetail as BookDetailModel, BookSearchResponse } from '../models/catalog.models';

const DETAIL: BookDetailModel = {
  id: 'b-1',
  title: 'Dune',
  synopsis: null,
  originalPublicationYear: 1965,
  authors: [{ id: 'a-1', name: 'Frank Herbert' }],
  genres: [],
  editions: [],
  externalIdentifiers: [],
  averageRating: null,
  reviewCount: 0
};

function searchResponse(available: boolean): BookSearchResponse {
  return {
    local: { content: [], page: 0, size: 10, totalElements: 0, totalPages: 0 },
    external: {
      available,
      content: available
        ? [{
            bookId: null, provider: 'OPEN_LIBRARY', externalId: '/works/OL45883W', title: 'Dune',
            authors: [{ name: 'Frank Herbert' }], originalPublicationYear: 1965, coverUrl: null, imported: false
          }]
        : [],
      page: 0,
      size: 10,
      totalElements: available ? 1 : 0
    }
  };
}

function setup(catalog: Partial<CatalogService>, routeId = 'b-1') {
  TestBed.configureTestingModule({
    providers: [
      provideRouter([]),
      { provide: CatalogService, useValue: catalog },
      { provide: ActivatedRoute, useValue: { paramMap: of(convertToParamMap({ id: routeId })) } }
    ]
  });
}

describe('Catalog pages', () => {

  it('detail shows "Valoración no disponible" while Reading Service has no ratings', () => {
    setup({ getBook: vi.fn().mockReturnValue(of(DETAIL)) });
    const fixture = TestBed.createComponent(BookDetail);
    fixture.detectChanges();

    const text = (fixture.nativeElement as HTMLElement).textContent ?? '';
    expect(text).toContain('Dune');
    expect(text).toContain('Frank Herbert');
    expect(text).toContain('Valoración no disponible');
    expect(text).toContain('Sinopsis no disponible.');
  });

  it('detail shows a not-found message', () => {
    setup({ getBook: vi.fn().mockReturnValue(throwError(() => new HttpErrorResponse({ status: 404 }))) });
    const fixture = TestBed.createComponent(BookDetail);
    fixture.detectChanges();

    expect((fixture.nativeElement as HTMLElement).textContent).toContain('no existe');
  });

  it('list loads genres and the first page', () => {
    const listBooks = vi.fn().mockReturnValue(of({
      content: [{ id: 'b-1', title: 'Dune', originalPublicationYear: 1965, authors: [], genres: [] }],
      page: 0, size: 20, totalElements: 1, totalPages: 1
    }));
    setup({ listBooks, listGenres: vi.fn().mockReturnValue(of([{ id: 'g-1', name: 'Fantasía', description: null }])) });
    const fixture = TestBed.createComponent(BookList);
    fixture.detectChanges();

    expect(listBooks).toHaveBeenCalledWith(null, 0);
    const text = (fixture.nativeElement as HTMLElement).textContent ?? '';
    expect(text).toContain('Dune');
    expect(text).toContain('Fantasía');
  });

  it('search keeps local results visible when Open Library is unavailable', () => {
    setup({ search: vi.fn().mockReturnValue(of(searchResponse(false))) });
    const fixture = TestBed.createComponent(BookSearch);
    const component = fixture.componentInstance as unknown as { title: string; search(page: number): void };
    component.title = 'Dune';
    component.search(0);
    fixture.detectChanges();

    expect((fixture.nativeElement as HTMLElement).textContent).toContain('Open Library no está disponible');
  });

  it('import resolves the external work and navigates to the local detail', () => {
    const resolve = vi.fn().mockReturnValue(of({
      bookId: 'b-9', provider: 'OPEN_LIBRARY', externalId: '/works/OL45883W', created: true
    }));
    setup({ search: vi.fn().mockReturnValue(of(searchResponse(true))), resolve });
    const router = TestBed.inject(Router);
    const navigate = vi.spyOn(router, 'navigate').mockResolvedValue(true);
    const fixture = TestBed.createComponent(BookSearch);
    const component = fixture.componentInstance as unknown as { title: string; search(page: number): void };
    component.title = 'Dune';
    component.search(0);
    fixture.detectChanges();

    const button = (fixture.nativeElement as HTMLElement).querySelector('li button') as HTMLButtonElement;
    button.click();

    expect(resolve).toHaveBeenCalledWith('/works/OL45883W');
    expect(navigate).toHaveBeenCalledWith(['/books', 'b-9']);
  });

  it('search requires a criterion before calling the API', () => {
    const search = vi.fn();
    setup({ search });
    const fixture = TestBed.createComponent(BookSearch);
    (fixture.componentInstance as unknown as { search(page: number): void }).search(0);
    fixture.detectChanges();

    expect(search).not.toHaveBeenCalled();
    expect((fixture.nativeElement as HTMLElement).textContent).toContain('Ingresa un título o un autor.');
  });
});

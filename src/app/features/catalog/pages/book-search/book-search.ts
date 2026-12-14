import { Component, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';

import { BookSearchResponse, ExternalBook } from '../../models/catalog.models';
import { CatalogService, authorNames, catalogErrorMessage } from '../../services/catalog.service';

/**
 * API-007 y API-009: búsqueda con resultados locales y de Open Library
 * diferenciados, e importación bajo demanda de una obra externa.
 */
@Component({
  selector: 'app-book-search',
  imports: [FormsModule, RouterLink],
  template: `
    <section>
      <h2>Buscar libros</h2>

      <form (ngSubmit)="search(0)">
        <label>Título: <input name="title" [(ngModel)]="title" maxlength="200"></label>
        <label>Autor: <input name="author" [(ngModel)]="author" maxlength="200"></label>
        <button type="submit" [disabled]="loading()">Buscar</button>
      </form>

      @if (message()) {
        <p role="alert">{{ message() }}</p>
      }
      @if (loading()) {
        <p>Buscando...</p>
      }

      @if (result(); as current) {
        <h3>En goBook</h3>
        @if (current.local.content.length === 0) {
          <p>Sin resultados en el catálogo local.</p>
        } @else {
          <ul>
            @for (book of current.local.content; track book.id) {
              <li><a [routerLink]="['/books', book.id]">{{ book.title }}</a> — {{ names(book.authors) }}</li>
            }
          </ul>
        }

        <h3>En Open Library</h3>
        @if (!current.external.available) {
          <p>Open Library no está disponible en este momento. El catálogo local sigue funcionando.</p>
        } @else if (current.external.content.length === 0) {
          <p>Sin resultados externos.</p>
        } @else {
          <ul>
            @for (book of current.external.content; track book.externalId) {
              <li>
                {{ book.title }} — {{ names(book.authors) }}
                @if (book.originalPublicationYear) { ({{ book.originalPublicationYear }}) }
                @if (book.imported && book.bookId) {
                  <a [routerLink]="['/books', book.bookId]">Ver en goBook</a>
                } @else {
                  <button type="button" (click)="importBook(book)" [disabled]="importing() === book.externalId">
                    {{ importing() === book.externalId ? 'Importando...' : 'Importar' }}
                  </button>
                }
              </li>
            }
          </ul>
        }

        <p>
          <button type="button" (click)="search(current.local.page - 1)" [disabled]="current.local.page === 0 || loading()">Anterior</button>
          Página {{ current.local.page + 1 }}
          <button type="button" (click)="search(current.local.page + 1)" [disabled]="!hasNext(current) || loading()">Siguiente</button>
        </p>
      }
    </section>
  `
})
export class BookSearch {

  private readonly catalog = inject(CatalogService);
  private readonly router = inject(Router);

  protected title = '';
  protected author = '';
  protected readonly result = signal<BookSearchResponse | null>(null);
  protected readonly loading = signal(false);
  protected readonly importing = signal<string | null>(null);
  protected readonly message = signal<string | null>(null);
  protected readonly names = authorNames;

  search(page: number): void {
    if (!this.title.trim() && !this.author.trim()) {
      this.message.set('Ingresa un título o un autor.');
      return;
    }
    this.loading.set(true);
    this.message.set(null);
    this.catalog.search(this.title, this.author, Math.max(page, 0)).subscribe({
      next: result => {
        this.result.set(result);
        this.loading.set(false);
      },
      error: error => {
        this.message.set(catalogErrorMessage(error));
        this.loading.set(false);
      }
    });
  }

  importBook(book: ExternalBook): void {
    this.importing.set(book.externalId);
    this.message.set(null);
    this.catalog.resolve(book.externalId).subscribe({
      next: response => {
        this.importing.set(null);
        void this.router.navigate(['/books', response.bookId]);
      },
      error: error => {
        this.importing.set(null);
        this.message.set(catalogErrorMessage(error));
      }
    });
  }

  protected hasNext(current: BookSearchResponse): boolean {
    const localMore = current.local.page + 1 < current.local.totalPages;
    const externalMore = (current.external.page + 1) * current.external.size < current.external.totalElements;
    return localMore || externalMore;
  }
}

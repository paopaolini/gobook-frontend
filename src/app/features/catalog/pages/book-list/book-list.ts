import { Component, OnInit, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';

import { Book, Genre, PageResponse } from '../../models/catalog.models';
import { CatalogService, authorNames, catalogErrorMessage } from '../../services/catalog.service';

/** API-005 y API-008: catálogo local con filtro por género y paginación. */
@Component({
  selector: 'app-book-list',
  imports: [FormsModule, RouterLink],
  template: `
    <section>
      <h2>Catálogo</h2>

      <label>
        Género:
        <select [ngModel]="genreId()" (ngModelChange)="selectGenre($event)" name="genre">
          <option value="">Todos</option>
          @for (genre of genres(); track genre.id) {
            <option [value]="genre.id">{{ genre.name }}</option>
          }
        </select>
      </label>
      <a routerLink="/books/search">Buscar e importar libros</a>

      @if (loading()) {
        <p>Cargando...</p>
      } @else if (error()) {
        <p role="alert">{{ error() }}</p>
      } @else if (page(); as current) {
        @if (current.content.length === 0) {
          <p>No hay libros en el catálogo para este criterio.</p>
        } @else {
          <ul>
            @for (book of current.content; track book.id) {
              <li>
                <a [routerLink]="['/books', book.id]">{{ book.title }}</a>
                — {{ names(book.authors) }}
                @if (book.originalPublicationYear) { ({{ book.originalPublicationYear }}) }
              </li>
            }
          </ul>
          <p>
            <button type="button" (click)="load(current.page - 1)" [disabled]="current.page === 0">Anterior</button>
            Página {{ current.page + 1 }} de {{ current.totalPages || 1 }}
            <button type="button" (click)="load(current.page + 1)" [disabled]="current.page + 1 >= current.totalPages">Siguiente</button>
          </p>
        }
      }
    </section>
  `
})
export class BookList implements OnInit {

  private readonly catalog = inject(CatalogService);

  protected readonly genres = signal<Genre[]>([]);
  protected readonly genreId = signal('');
  protected readonly page = signal<PageResponse<Book> | null>(null);
  protected readonly loading = signal(false);
  protected readonly error = signal<string | null>(null);
  protected readonly names = authorNames;

  ngOnInit(): void {
    this.catalog.listGenres().subscribe({
      next: genres => this.genres.set(genres),
      error: () => this.genres.set([])
    });
    this.load(0);
  }

  selectGenre(genreId: string): void {
    this.genreId.set(genreId);
    this.load(0);
  }

  load(page: number): void {
    this.loading.set(true);
    this.error.set(null);
    this.catalog.listBooks(this.genreId() || null, Math.max(page, 0)).subscribe({
      next: result => {
        this.page.set(result);
        this.loading.set(false);
      },
      error: error => {
        this.error.set(catalogErrorMessage(error));
        this.loading.set(false);
      }
    });
  }
}

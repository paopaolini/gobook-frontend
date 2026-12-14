import { Component, OnInit, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';

import { Genre } from '../../../catalog/models/catalog.models';
import { CatalogService } from '../../../catalog/services/catalog.service';
import { ReadingService, readingErrorMessage } from '../../../reading/services/reading.service';

/** API-017 a API-020: administración mínima del catálogo (solo ADMIN). */
@Component({
  selector: 'app-admin-catalog',
  imports: [FormsModule],
  template: `
    <section>
      <h2>Administración del catálogo</h2>

      <h3>Importar obra de Open Library</h3>
      <form (ngSubmit)="importBook()">
        <input name="externalId" [(ngModel)]="externalId" placeholder="/works/OL45883W" maxlength="40" required>
        <button type="submit">Importar</button>
      </form>

      <h3>Editar libro</h3>
      <form (ngSubmit)="updateBook()">
        <input name="bookId" [(ngModel)]="bookId" placeholder="ID del libro" required>
        <input name="bookTitle" [(ngModel)]="bookTitle" placeholder="Nuevo título (opcional)" maxlength="500">
        <textarea name="synopsis" [(ngModel)]="synopsis" placeholder="Nueva sinopsis (opcional)"></textarea>
        <select name="bookStatus" [(ngModel)]="bookStatus">
          <option value="">Sin cambio de estado</option>
          <option value="ACTIVE">ACTIVE</option>
          <option value="INACTIVE">INACTIVE</option>
        </select>
        <button type="submit">Actualizar libro</button>
      </form>

      <h3>Géneros</h3>
      <form (ngSubmit)="createGenre()">
        <input name="genreName" [(ngModel)]="genreName" placeholder="Nombre" maxlength="100" required>
        <input name="genreDescription" [(ngModel)]="genreDescription" placeholder="Descripción">
        <button type="submit">Crear género</button>
      </form>
      <ul>
        @for (genre of genres(); track genre.id) {
          <li>{{ genre.name }} <button type="button" (click)="deactivate(genre)">Desactivar</button></li>
        }
      </ul>

      @if (message()) { <p role="status">{{ message() }}</p> }
      @if (error()) { <p role="alert">{{ error() }}</p> }
    </section>
  `
})
export class AdminCatalog implements OnInit {

  private readonly reading = inject(ReadingService);
  private readonly catalog = inject(CatalogService);

  protected readonly genres = signal<Genre[]>([]);
  protected readonly message = signal<string | null>(null);
  protected readonly error = signal<string | null>(null);
  protected externalId = '';
  protected bookId = '';
  protected bookTitle = '';
  protected synopsis = '';
  protected bookStatus = '';
  protected genreName = '';
  protected genreDescription = '';

  ngOnInit(): void {
    this.loadGenres();
  }

  protected importBook(): void {
    this.run(this.reading.adminImport(this.externalId.trim()), result => {
      const value = result as { bookId: string; created: boolean };
      return value.created ? `Obra importada (${value.bookId}).` : `La obra ya existía (${value.bookId}).`;
    });
  }

  protected updateBook(): void {
    const changes: Record<string, unknown> = {};
    if (this.bookTitle.trim()) { changes['title'] = this.bookTitle.trim(); }
    if (this.synopsis.trim()) { changes['synopsis'] = this.synopsis.trim(); }
    if (this.bookStatus) { changes['status'] = this.bookStatus; }
    this.run(this.reading.adminUpdateBook(this.bookId.trim(), changes), () => 'Libro actualizado.');
  }

  protected createGenre(): void {
    this.run(this.reading.adminCreateGenre(this.genreName.trim(), this.genreDescription.trim()), () => {
      this.loadGenres();
      return 'Género creado.';
    });
  }

  protected deactivate(genre: Genre): void {
    this.run(this.reading.adminUpdateGenre(genre.id, { status: 'INACTIVE' }), () => {
      this.loadGenres();
      return `Género "${genre.name}" desactivado.`;
    });
  }

  private loadGenres(): void {
    this.catalog.listGenres().subscribe({ next: genres => this.genres.set(genres), error: () => this.genres.set([]) });
  }

  private run<T>(request: import('rxjs').Observable<T>, success: (value: T) => string): void {
    this.message.set(null);
    this.error.set(null);
    request.subscribe({
      next: value => this.message.set(success(value)),
      error: error => this.error.set(readingErrorMessage(error))
    });
  }
}

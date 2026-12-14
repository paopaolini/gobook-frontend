import { Component, OnInit, inject, signal } from '@angular/core';
import { ActivatedRoute, RouterLink } from '@angular/router';

import { BookDetail as BookDetailModel } from '../../models/catalog.models';
import { CatalogService, authorNames, catalogErrorMessage, ratingText } from '../../services/catalog.service';

/** API-006: detalle de un libro del catálogo local. */
@Component({
  selector: 'app-book-detail',
  imports: [RouterLink],
  template: `
    <section>
      <a routerLink="/books">Volver al catálogo</a>

      @if (loading()) {
        <p>Cargando...</p>
      } @else if (error()) {
        <p role="alert">{{ error() }}</p>
      } @else if (book(); as current) {
        <h2>{{ current.title }}</h2>
        <p><strong>Autores:</strong> {{ names(current.authors) }}</p>
        <p><strong>Año de publicación:</strong> {{ current.originalPublicationYear ?? 'No informado' }}</p>
        <p><strong>Géneros:</strong>
          @for (genre of current.genres; track genre.id; let last = $last) {
            {{ genre.name }}@if (!last) {, }
          } @empty {
            Sin géneros asignados
          }
        </p>
        <p><strong>Valoración:</strong> <span class="rating">{{ rating(current) }}</span></p>
        <p><strong>Sinopsis:</strong> {{ current.synopsis ?? 'Sinopsis no disponible.' }}</p>
        @if (current.externalIdentifiers.length) {
          <p><small>Origen: {{ current.externalIdentifiers[0].provider }} {{ current.externalIdentifiers[0].externalId }}</small></p>
        }
      }
    </section>
  `
})
export class BookDetail implements OnInit {

  private readonly catalog = inject(CatalogService);
  private readonly route = inject(ActivatedRoute);

  protected readonly book = signal<BookDetailModel | null>(null);
  protected readonly loading = signal(true);
  protected readonly error = signal<string | null>(null);
  protected readonly names = authorNames;
  protected readonly rating = ratingText;

  ngOnInit(): void {
    this.route.paramMap.subscribe(params => {
      const id = params.get('id') ?? '';
      this.loading.set(true);
      this.error.set(null);
      this.catalog.getBook(id).subscribe({
        next: book => {
          this.book.set(book);
          this.loading.set(false);
        },
        error: error => {
          this.error.set(catalogErrorMessage(error));
          this.loading.set(false);
        }
      });
    });
  }
}

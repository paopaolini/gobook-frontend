import { Component, OnInit, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, RouterLink } from '@angular/router';

import { BookDetail as BookDetailModel } from '../../models/catalog.models';
import { CatalogService, authorNames, catalogErrorMessage, ratingText } from '../../services/catalog.service';
import { ReadingService, Review, readingErrorMessage } from '../../../reading/services/reading.service';

/** API-006 con valoración real, API-011 (agregar a biblioteca) y API-013 a API-016 (reseñas). */
@Component({
  selector: 'app-book-detail',
  imports: [RouterLink, FormsModule],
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

        <button type="button" (click)="addToLibrary(current.id)">Agregar a mi biblioteca</button>

        <h3>Reseñas</h3>
        @if (!myReview()) {
          <form (ngSubmit)="publish(current.id)">
            <label>Calificación:
              <select name="rating" [(ngModel)]="newRating">
                @for (value of [5, 4, 3, 2, 1]; track value) { <option [ngValue]="value">{{ value }}</option> }
              </select>
            </label>
            <label>Reseña: <textarea name="content" [(ngModel)]="newContent" maxlength="2000" required></textarea></label>
            <button type="submit">Publicar reseña</button>
          </form>
        }
        <ul>
          @for (review of reviews(); track review.id) {
            <li>
              <strong>{{ review.username ?? 'Usuario no disponible' }}</strong> — {{ review.rating }}/5
              @if (editingId() === review.id) {
                <select name="editRating" [(ngModel)]="editRating">
                  @for (value of [5, 4, 3, 2, 1]; track value) { <option [ngValue]="value">{{ value }}</option> }
                </select>
                <textarea name="editContent" [(ngModel)]="editContent" maxlength="2000"></textarea>
                <button type="button" (click)="saveEdit(current.id, review)">Guardar</button>
                <button type="button" (click)="editingId.set(null)">Cancelar</button>
              } @else {
                <p>{{ review.content }}</p>
                @if (review.mine) {
                  <button type="button" (click)="startEdit(review)">Editar</button>
                  <button type="button" (click)="remove(current.id, review)">Eliminar</button>
                }
              }
            </li>
          } @empty {
            <li>Este libro aún no tiene reseñas.</li>
          }
        </ul>
        @if (actionMessage()) { <p role="status">{{ actionMessage() }}</p> }
        @if (actionError()) { <p role="alert">{{ actionError() }}</p> }
      }
    </section>
  `
})
export class BookDetail implements OnInit {

  private readonly catalog = inject(CatalogService);
  private readonly reading = inject(ReadingService);
  private readonly route = inject(ActivatedRoute);

  protected readonly book = signal<BookDetailModel | null>(null);
  protected readonly reviews = signal<Review[]>([]);
  protected readonly myReview = signal<Review | null>(null);
  protected readonly loading = signal(true);
  protected readonly error = signal<string | null>(null);
  protected readonly actionMessage = signal<string | null>(null);
  protected readonly actionError = signal<string | null>(null);
  protected readonly editingId = signal<string | null>(null);
  protected readonly names = authorNames;
  protected readonly rating = ratingText;
  protected newRating = 5;
  protected newContent = '';
  protected editRating = 5;
  protected editContent = '';

  ngOnInit(): void {
    this.route.paramMap.subscribe(params => {
      const id = params.get('id') ?? '';
      this.loading.set(true);
      this.error.set(null);
      this.loadBook(id);
      this.loadReviews(id);
    });
  }

  protected addToLibrary(bookId: string): void {
    this.reset();
    this.reading.addToLibrary(bookId).subscribe({
      next: () => this.actionMessage.set('Libro agregado a tu biblioteca.'),
      error: error => this.actionError.set(readingErrorMessage(error))
    });
  }

  protected publish(bookId: string): void {
    this.reset();
    this.reading.createReview(bookId, this.newContent, this.newRating).subscribe({
      next: () => { this.newContent = ''; this.actionMessage.set('Reseña publicada.'); this.refresh(bookId); },
      error: error => this.actionError.set(readingErrorMessage(error))
    });
  }

  protected startEdit(review: Review): void {
    this.editingId.set(review.id);
    this.editRating = review.rating;
    this.editContent = review.content;
  }

  protected saveEdit(bookId: string, review: Review): void {
    this.reset();
    this.reading.updateReview(review.id, this.editContent, this.editRating).subscribe({
      next: () => { this.editingId.set(null); this.actionMessage.set('Reseña actualizada.'); this.refresh(bookId); },
      error: error => this.actionError.set(readingErrorMessage(error))
    });
  }

  protected remove(bookId: string, review: Review): void {
    this.reset();
    this.reading.deleteReview(review.id).subscribe({
      next: () => { this.actionMessage.set('Reseña eliminada.'); this.refresh(bookId); },
      error: error => this.actionError.set(readingErrorMessage(error))
    });
  }

  private refresh(bookId: string): void {
    this.loadBook(bookId, false);
    this.loadReviews(bookId);
  }

  private loadBook(id: string, showLoading = true): void {
    this.catalog.getBook(id).subscribe({
      next: book => {
        this.book.set(book);
        if (showLoading) { this.loading.set(false); }
      },
      error: error => {
        this.error.set(catalogErrorMessage(error));
        this.loading.set(false);
      }
    });
  }

  private loadReviews(bookId: string): void {
    this.reading.getReviews(bookId).subscribe({
      next: page => {
        this.reviews.set(page.content);
        this.myReview.set(page.content.find(review => review.mine) ?? null);
      },
      error: () => this.reviews.set([])
    });
  }

  private reset(): void {
    this.actionMessage.set(null);
    this.actionError.set(null);
  }
}

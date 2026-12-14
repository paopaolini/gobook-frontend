import { Component, OnInit, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { catchError, map, of } from 'rxjs';

import { CatalogService } from '../../../catalog/services/catalog.service';
import {
  LibraryEntry, READING_STATUSES, ReadingService, ReadingStatus, STATUS_LABELS, readingErrorMessage
} from '../../services/reading.service';

/** API-010 a API-012: biblioteca personal y estados de lectura. */
@Component({
  selector: 'app-library',
  imports: [FormsModule, RouterLink],
  template: `
    <section>
      <h2>Mi biblioteca</h2>
      <label>Estado:
        <select name="filter" [(ngModel)]="filter" (ngModelChange)="load()">
          <option value="">Todos</option>
          @for (status of statuses; track status) { <option [value]="status">{{ labels[status] }}</option> }
        </select>
      </label>

      @if (loading()) {
        <p>Cargando...</p>
      } @else {
        <ul>
          @for (entry of entries(); track entry.id) {
            <li>
              <a [routerLink]="['/books', entry.bookId]">{{ titles()[entry.bookId] ?? 'Libro' }}</a>
              —
              <select [ngModel]="entry.status" (ngModelChange)="changeStatus(entry, $event)" [attr.aria-label]="'Estado'">
                @for (status of statuses; track status) { <option [value]="status">{{ labels[status] }}</option> }
              </select>
              @if (entry.completedAt) { <small> (completado {{ entry.completedAt.substring(0, 10) }})</small> }
            </li>
          } @empty {
            <li>No hay libros en tu biblioteca con este filtro.</li>
          }
        </ul>
      }
      @if (error()) { <p role="alert">{{ error() }}</p> }
    </section>
  `
})
export class Library implements OnInit {

  private readonly reading = inject(ReadingService);
  private readonly catalog = inject(CatalogService);

  protected readonly statuses = READING_STATUSES;
  protected readonly labels = STATUS_LABELS;
  protected readonly entries = signal<LibraryEntry[]>([]);
  protected readonly titles = signal<Record<string, string | undefined>>({});
  protected readonly loading = signal(true);
  protected readonly error = signal<string | null>(null);
  protected filter = '';

  ngOnInit(): void {
    this.load();
  }

  protected load(): void {
    this.loading.set(true);
    this.error.set(null);
    this.reading.getLibrary(this.filter).subscribe({
      next: page => {
        this.entries.set(page.content);
        this.loading.set(false);
        this.loadTitles(page.content.map(entry => entry.bookId));
      },
      error: error => { this.error.set(readingErrorMessage(error)); this.loading.set(false); }
    });
  }

  protected changeStatus(entry: LibraryEntry, status: ReadingStatus): void {
    this.reading.updateStatus(entry.id, status).subscribe({
      next: updated => this.entries.update(list => list.map(e => (e.id === updated.id ? updated : e))),
      error: error => this.error.set(readingErrorMessage(error))
    });
  }

  /** Títulos con concurrencia limitada (deuda técnica: endpoint por lotes o enriquecimiento en BFF). */
  private loadTitles(bookIds: string[]): void {
    this.reading.lookupTitles(bookIds, id => this.catalog.getBook(id).pipe(
      map(book => [id, book.title] as const),
      catchError(() => of([id, 'Libro no disponible'] as const))
    )).subscribe(pairs => this.titles.set(Object.fromEntries(pairs)));
  }
}

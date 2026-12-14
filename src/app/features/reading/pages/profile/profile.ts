import { Component, OnInit, inject, signal } from '@angular/core';
import { HttpErrorResponse } from '@angular/common/http';
import { FormsModule } from '@angular/forms';

import { Genre } from '../../../catalog/models/catalog.models';
import { CatalogService } from '../../../catalog/services/catalog.service';
import { Profile as ProfileModel, ReadingService, readingErrorMessage } from '../../services/reading.service';

/** API-001 a API-004: perfil propio y géneros favoritos. */
@Component({
  selector: 'app-profile',
  imports: [FormsModule],
  template: `
    <section>
      <h2>Mi perfil</h2>
      @if (loading()) {
        <p>Cargando...</p>
      } @else {
        @if (!profile()) {
          <p>Aún no tienes perfil. Crea uno para comenzar.</p>
        }
        <form (ngSubmit)="save()">
          <label>Nombre de usuario: <input name="username" [(ngModel)]="username" maxlength="50" required></label>
          <label>Biografía: <textarea name="biography" [(ngModel)]="biography" maxlength="1000"></textarea></label>
          <button type="submit">{{ profile() ? 'Guardar cambios' : 'Crear perfil' }}</button>
        </form>

        @if (profile()) {
          <h3>Géneros favoritos (máximo 10)</h3>
          @for (genre of genres(); track genre.id) {
            <label>
              <input type="checkbox" [checked]="selected.has(genre.id)" (change)="toggle(genre.id)"> {{ genre.name }}
            </label>
          }
          <button type="button" (click)="saveGenres()">Guardar géneros</button>
        }
      }
      @if (message()) { <p role="status">{{ message() }}</p> }
      @if (error()) { <p role="alert">{{ error() }}</p> }
    </section>
  `
})
export class Profile implements OnInit {

  private readonly reading = inject(ReadingService);
  private readonly catalog = inject(CatalogService);

  protected readonly profile = signal<ProfileModel | null>(null);
  protected readonly genres = signal<Genre[]>([]);
  protected readonly loading = signal(true);
  protected readonly message = signal<string | null>(null);
  protected readonly error = signal<string | null>(null);
  protected username = '';
  protected biography = '';
  protected selected = new Set<string>();

  ngOnInit(): void {
    this.catalog.listGenres().subscribe({ next: genres => this.genres.set(genres), error: () => this.genres.set([]) });
    this.reading.getProfile().subscribe({
      next: profile => { this.apply(profile); this.loading.set(false); },
      error: (error: unknown) => {
        if (!(error instanceof HttpErrorResponse && error.status === 404)) {
          this.error.set(readingErrorMessage(error));
        }
        this.loading.set(false);
      }
    });
  }

  protected save(): void {
    this.message.set(null);
    this.error.set(null);
    const request = this.profile()
      ? this.reading.updateProfile(this.username, this.biography)
      : this.reading.createProfile(this.username, this.biography);
    request.subscribe({
      next: profile => { this.apply(profile); this.message.set('Perfil guardado.'); },
      error: error => this.error.set(readingErrorMessage(error))
    });
  }

  protected toggle(id: string): void {
    if (this.selected.has(id)) {
      this.selected.delete(id);
    } else {
      this.selected.add(id);
    }
  }

  protected saveGenres(): void {
    this.message.set(null);
    this.error.set(null);
    this.reading.updateGenres([...this.selected]).subscribe({
      next: profile => { this.apply(profile); this.message.set('Géneros favoritos guardados.'); },
      error: error => this.error.set(readingErrorMessage(error))
    });
  }

  private apply(profile: ProfileModel): void {
    this.profile.set(profile);
    this.username = profile.username;
    this.biography = profile.biography ?? '';
    this.selected = new Set(profile.favoriteGenreIds);
  }
}

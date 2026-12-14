
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { BehaviorSubject, of, throwError } from 'rxjs';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { App } from './app';
import { AuthService } from './core/auth/auth.service';

describe('App', () => {

  let isAuthenticated$: BehaviorSubject<boolean>;

  let authServiceMock: {
    isAuthenticated$: BehaviorSubject<boolean>;
    initialize: ReturnType<typeof vi.fn>;
    login: ReturnType<typeof vi.fn>;
    logout: ReturnType<typeof vi.fn>;
  };

  beforeEach(async () => {

    isAuthenticated$ = new BehaviorSubject<boolean>(false);

    authServiceMock = {
      isAuthenticated$,
      initialize: vi.fn().mockReturnValue(of({
        isAuthenticated: false
      })),
      login: vi.fn(),
      logout: vi.fn()
    };

    await TestBed.configureTestingModule({
      imports: [App],
      providers: [
        provideRouter([]),
        {
          provide: AuthService,
          useValue: authServiceMock
        }
      ]
    }).compileComponents();

  });

  it('should create the app', () => {
    const fixture = TestBed.createComponent(App);

    expect(fixture.componentInstance).toBeTruthy();
  });

  it('should render goBook title', () => {
    const fixture = TestBed.createComponent(App);

    fixture.detectChanges();

    const compiled = fixture.nativeElement as HTMLElement;

    expect(
      compiled.querySelector('h1')?.textContent
    ).toContain('goBook');
  });

  it('should display unauthenticated state', () => {
    const fixture = TestBed.createComponent(App);

    fixture.detectChanges();

    const compiled = fixture.nativeElement as HTMLElement;

    expect(compiled.textContent)
      .toContain('No has iniciado sesión.');

    expect(compiled.querySelector('button')?.textContent)
      .toContain('Iniciar sesión');
  });

  it('should display authenticated state', () => {
    isAuthenticated$.next(true);

    const fixture = TestBed.createComponent(App);

    fixture.detectChanges();

    const compiled = fixture.nativeElement as HTMLElement;

    expect(compiled.textContent)
      .toContain('Sesión iniciada correctamente.');

    expect(compiled.querySelector('button')?.textContent)
      .toContain('Cerrar sesión');
  });

  it('should call login when login button is clicked', () => {
    const fixture = TestBed.createComponent(App);

    fixture.detectChanges();

    const compiled = fixture.nativeElement as HTMLElement;

    compiled.querySelector('button')?.click();

    expect(authServiceMock.login).toHaveBeenCalledTimes(1);
  });

  it('should call logout when logout button is clicked', () => {
    isAuthenticated$.next(true);

    const fixture = TestBed.createComponent(App);

    fixture.detectChanges();

    const compiled = fixture.nativeElement as HTMLElement;

    compiled.querySelector('button')?.click();

    expect(authServiceMock.logout).toHaveBeenCalledTimes(1);
  });

  it('should display authentication initialization error', () => {
    authServiceMock.initialize.mockReturnValue(
      throwError(() => new Error('Authentication error'))
    );

    const fixture = TestBed.createComponent(App);

    fixture.detectChanges();

    const compiled = fixture.nativeElement as HTMLElement;

    expect(compiled.textContent)
      .toContain('No se pudo comprobar la autenticación.');
  });

});

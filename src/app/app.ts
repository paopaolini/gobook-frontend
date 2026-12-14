import { Component, inject, OnInit, signal } from '@angular/core';
import { RouterLink, RouterOutlet } from '@angular/router';
import { AsyncPipe } from '@angular/common';
import { AuthService } from './core/auth/auth.service';

@Component({
  selector: 'app-root',
  imports: [RouterOutlet, RouterLink, AsyncPipe],
  templateUrl: './app.html',
  styleUrl: './app.scss',
})
export class App implements OnInit {

  private readonly authService = inject(AuthService);

  protected readonly title = signal('goBook');

  protected readonly isAuthenticated$ =
    this.authService.isAuthenticated$;

  protected readonly authReady = signal(false);

  protected readonly authError = signal(false);

  ngOnInit(): void {
    this.authService.initialize().subscribe({
      next: () => {
        this.authReady.set(true);
      },
      error: () => {
        this.authError.set(true);
        this.authReady.set(true);
      }
    });
  }

  login(): void {
    this.authService.login();
  }
  logout(): void {
  this.authService.logout();
  }
}

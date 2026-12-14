import { Routes } from '@angular/router';

import { authGuard } from './core/guards/auth.guard';
import { ProtectedTest } from './features/auth/pages/protected-test/protected-test';

export const routes: Routes = [
  {
    path: 'protected-test',
    component: ProtectedTest,
    canActivate: [authGuard]
  }
];

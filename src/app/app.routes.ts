import { Routes } from '@angular/router';

import { authGuard } from './core/guards/auth.guard';
import { roleGuard } from './core/guards/role.guard';
import { ProtectedTest } from './features/auth/pages/protected-test/protected-test';
import { Forbidden } from './features/auth/pages/forbidden/forbidden';
import { AdminTest } from './features/admin/pages/admin-test/admin-test';

export const routes: Routes = [
  {
    path: 'protected-test',
    component: ProtectedTest,
    canActivate: [authGuard]
  },
  {
    path: 'admin-test',
    component: AdminTest,
    canActivate: [authGuard, roleGuard(['ADMIN'])]
  },
  {
    path: 'forbidden',
    component: Forbidden
  }
];

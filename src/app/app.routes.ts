import { Routes } from '@angular/router';

import { authGuard } from './core/guards/auth.guard';
import { roleGuard } from './core/guards/role.guard';
import { ProtectedTest } from './features/auth/pages/protected-test/protected-test';
import { Forbidden } from './features/auth/pages/forbidden/forbidden';
import { AdminTest } from './features/admin/pages/admin-test/admin-test';
import { BookList } from './features/catalog/pages/book-list/book-list';
import { BookSearch } from './features/catalog/pages/book-search/book-search';
import { BookDetail } from './features/catalog/pages/book-detail/book-detail';
import { Profile } from './features/reading/pages/profile/profile';
import { Library } from './features/reading/pages/library/library';
import { AdminCatalog } from './features/admin/pages/admin-catalog/admin-catalog';

export const routes: Routes = [
  {
    path: 'books',
    component: BookList,
    canActivate: [authGuard]
  },
  {
    path: 'books/search',
    component: BookSearch,
    canActivate: [authGuard]
  },
  {
    path: 'books/:id',
    component: BookDetail,
    canActivate: [authGuard]
  },
  {
    path: 'profile',
    component: Profile,
    canActivate: [authGuard]
  },
  {
    path: 'library',
    component: Library,
    canActivate: [authGuard]
  },
  {
    path: 'admin/catalog',
    component: AdminCatalog,
    canActivate: [authGuard, roleGuard(['ADMIN'])]
  },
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

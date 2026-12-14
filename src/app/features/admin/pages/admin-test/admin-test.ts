import { Component, inject } from '@angular/core';
import { AsyncPipe } from '@angular/common';

import { AuthService } from '../../../../core/auth/auth.service';
import { requiredApiScope } from '../../../../core/config/api.config';

/**
 * Página administrativa TEMPORAL para validar el Role Guard.
 * Muestra roles y scopes leídos de los claims; nunca muestra tokens.
 */
@Component({
  selector: 'app-admin-test',
  imports: [AsyncPipe],
  templateUrl: './admin-test.html',
})
export class AdminTest {

  private readonly authService = inject(AuthService);

  protected readonly requiredApiScope = requiredApiScope;

  protected readonly roles$ = this.authService.getUserRoles();

  protected readonly scopes$ = this.authService.getScopes();

  protected readonly hasApiScope$ =
    this.authService.hasScope(requiredApiScope);

}

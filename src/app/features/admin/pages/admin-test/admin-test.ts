import { Component, inject, signal } from '@angular/core';
import { AsyncPipe } from '@angular/common';

import { AuthService } from '../../../../core/auth/auth.service';
import { requiredApiScope } from '../../../../core/config/api.config';
import { ProbeResultView } from '../../../auth/components/probe-result/probe-result';
import {
  ProbeResult,
  SecurityProbeService
} from '../../../auth/services/security-probe.service';

/**
 * Página administrativa TEMPORAL para validar el Role Guard.
 * Muestra roles y scopes leídos de los claims; nunca muestra tokens.
 */
@Component({
  selector: 'app-admin-test',
  imports: [AsyncPipe, ProbeResultView],
  templateUrl: './admin-test.html',
})
export class AdminTest {

  private readonly authService = inject(AuthService);

  protected readonly requiredApiScope = requiredApiScope;

  protected readonly roles$ = this.authService.getUserRoles();

  protected readonly scopes$ = this.authService.getScopes();

  protected readonly hasApiScope$ =
    this.authService.hasScope(requiredApiScope);

  private readonly probeService = inject(SecurityProbeService);

  protected readonly loading = signal(false);

  protected readonly adminResult = signal<ProbeResult | null>(null);

  probeAdmin(): void {
    this.loading.set(true);
    this.probeService.probeAdmin().subscribe(result => {
      this.adminResult.set(result);
      this.loading.set(false);
    });
  }

}

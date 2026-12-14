import { Component, input } from '@angular/core';

import type { ProbeResult } from '../../services/security-probe.service';

/** Muestra el estado HTTP y, si existen, subject, roles y scopes. */
@Component({
  selector: 'app-probe-result',
  template: `
    @if (result(); as probe) {
      <dl>
        <dt>Estado HTTP</dt>
        <dd data-testid="probe-status">{{ probe.status === 0 ? 'Sin respuesta (0)' : probe.status }}</dd>

        @if (probe.subject) {
          <dt>Subject</dt>
          <dd>{{ probe.subject }}</dd>
        }

        @if (probe.roles) {
          <dt>Roles</dt>
          <dd>{{ probe.roles.join(', ') || 'Ninguno' }}</dd>
        }

        @if (probe.scopes) {
          <dt>Scopes</dt>
          <dd>{{ probe.scopes.join(', ') || 'Ninguno' }}</dd>
        }
      </dl>
    }
  `,
})
export class ProbeResultView {
  readonly result = input<ProbeResult | null>(null);
}

import { Component, inject, signal } from '@angular/core';

import { ProbeResultView } from '../../components/probe-result/probe-result';
import {
  ProbeResult,
  SecurityProbeService
} from '../../services/security-probe.service';

@Component({
  selector: 'app-protected-test',
  imports: [ProbeResultView],
  templateUrl: './protected-test.html',
  styleUrl: './protected-test.scss',
})
export class ProtectedTest {

  private readonly probeService = inject(SecurityProbeService);

  protected readonly loading = signal(false);

  protected readonly meResult = signal<ProbeResult | null>(null);

  protected readonly adminResult = signal<ProbeResult | null>(null);

  probeMe(): void {
    this.loading.set(true);
    this.probeService.probeMe().subscribe(result => {
      this.meResult.set(result);
      this.loading.set(false);
    });
  }

  probeAdmin(): void {
    this.loading.set(true);
    this.probeService.probeAdmin().subscribe(result => {
      this.adminResult.set(result);
      this.loading.set(false);
    });
  }
}

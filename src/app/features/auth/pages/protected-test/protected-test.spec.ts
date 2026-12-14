import { TestBed } from '@angular/core/testing';
import { of } from 'rxjs';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { SecurityProbeService } from '../../services/security-probe.service';
import { ProtectedTest } from './protected-test';

describe('ProtectedTest', () => {

  let probeServiceMock: {
    probeMe: ReturnType<typeof vi.fn>;
    probeAdmin: ReturnType<typeof vi.fn>;
  };

  beforeEach(async () => {

    probeServiceMock = {
      probeMe: vi.fn().mockReturnValue(of({
        status: 200,
        subject: 'user-1',
        roles: ['READER'],
        scopes: ['gobook-api/access']
      })),
      probeAdmin: vi.fn().mockReturnValue(of({ status: 403 }))
    };

    await TestBed.configureTestingModule({
      imports: [ProtectedTest],
      providers: [
        { provide: SecurityProbeService, useValue: probeServiceMock }
      ]
    }).compileComponents();

  });

  function clickButton(compiled: HTMLElement, label: string): void {
    const button = Array.from(compiled.querySelectorAll('button'))
      .find(element => element.textContent?.includes(label));

    button?.click();
  }

  it('should show status, subject, roles and scopes for the authenticated API', () => {
    const fixture = TestBed.createComponent(ProtectedTest);
    fixture.detectChanges();

    const compiled = fixture.nativeElement as HTMLElement;

    clickButton(compiled, 'Probar API autenticada');
    fixture.detectChanges();

    expect(probeServiceMock.probeMe).toHaveBeenCalledTimes(1);
    expect(compiled.textContent).toContain('200');
    expect(compiled.textContent).toContain('user-1');
    expect(compiled.textContent).toContain('READER');
    expect(compiled.textContent).toContain('gobook-api/access');
  });

  it('should show only the status for the administrative API when forbidden', () => {
    const fixture = TestBed.createComponent(ProtectedTest);
    fixture.detectChanges();

    const compiled = fixture.nativeElement as HTMLElement;

    clickButton(compiled, 'Probar API administrativa');
    fixture.detectChanges();

    expect(probeServiceMock.probeAdmin).toHaveBeenCalledTimes(1);
    expect(compiled.querySelector('[data-testid="probe-status"]')?.textContent)
      .toContain('403');
    expect(compiled.textContent).not.toContain('Subject');
  });

});

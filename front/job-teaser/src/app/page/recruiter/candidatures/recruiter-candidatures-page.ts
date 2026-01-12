import { CommonModule } from '@angular/common';
import { Component, OnDestroy, OnInit, computed, signal } from '@angular/core';
import { DomSanitizer, SafeResourceUrl } from '@angular/platform-browser';
import { Router } from '@angular/router';
import {
  Candidature,
  CandidatureService,
  CandidatureStatus
} from '../../../services/candidature-service';
import { ButtonComponent } from '../../../shared/components/button/button.component';

@Component({
  selector: 'app-recruiter-candidatures-page',
  standalone: true,
  imports: [CommonModule, ButtonComponent],
  templateUrl: './recruiter-candidatures-page.html',
  styleUrl: './recruiter-candidatures-page.css'
})
export class RecruiterCandidaturesPage implements OnInit, OnDestroy {
  readonly candidatures = signal<Candidature[]>([]);
  readonly loading = signal(true);
  readonly error = signal<string | null>(null);
  readonly selectedId = signal<number | null>(null);
  readonly updating = signal(false);
  readonly statusError = signal<string | null>(null);
  readonly statusSuccess = signal<string | null>(null);
  readonly previewUrl = signal<SafeResourceUrl | null>(null);
  readonly previewTitle = signal<string | null>(null);
  readonly pendingStatus = signal<CandidatureStatus | null>(null);
  private readonly keydownListener = (event: KeyboardEvent) => {
    if (event.key === 'Escape') {
      this.closePreview();
    }
  };

  readonly selectedCandidature = computed(() => {
    const id = this.selectedId();
    if (id === null) {
      return null;
    }
    return this.candidatures().find((item) => item.id === id) ?? null;
  });

  constructor(
    private candidatureService: CandidatureService,
    private sanitizer: DomSanitizer,
    private router: Router
  ) {}

  ngOnInit(): void {
    this.fetchCandidatures();
  }

  ngOnDestroy(): void {
    this.cleanupPreviewState();
  }

  fetchCandidatures(): void {
    this.loading.set(true);
    this.error.set(null);
    this.candidatureService.getRecruiterCandidatures().subscribe({
      next: (candidatures) => {
        this.candidatures.set(candidatures);
        if (candidatures.length > 0) {
          this.selectedId.set(candidatures[0].id);
        } else {
          this.selectedId.set(null);
        }
        this.loading.set(false);
      },
      error: (err) => {
        const message = err?.error?.error ?? 'Impossible de charger les candidatures.';
        this.error.set(message);
        this.loading.set(false);
      }
    });
  }

  selectCandidature(id: number): void {
    this.selectedId.set(id);
    this.statusError.set(null);
    this.statusSuccess.set(null);
  }

  getInitials(candidature: Candidature): string {
    const firstname = candidature.user?.firstname ?? '';
    const lastname = candidature.user?.lastname ?? '';
    const combined = `${firstname} ${lastname}`.trim() || '??';
    return combined
      .split(' ')
      .map((part) => part.charAt(0).toUpperCase())
      .join('')
      .slice(0, 2);
  }

  getStatusLabel(status: CandidatureStatus): string {
    switch (status) {
      case 'INTERESSE':
        return 'Intéressé';
      case 'NON_INTERESSE':
        return 'Non intéressé';
      default:
        return 'En attente';
    }
  }

  getStatusClass(status: CandidatureStatus): string {
    switch (status) {
      case 'INTERESSE':
        return 'status-badge status-badge--success';
      case 'NON_INTERESSE':
        return 'status-badge status-badge--danger';
      default:
        return 'status-badge status-badge--warning';
    }
  }

  getPreviewUrl(fileUrl: string | null): SafeResourceUrl | null {
    const absolute = this.getAbsoluteUrl(fileUrl);
    if (!absolute) {
      return null;
    }
    return this.sanitizer.bypassSecurityTrustResourceUrl(absolute);
  }

  trackById(_index: number, candidature: Candidature): number {
    return candidature.id;
  }

  openMessages(candidatureId: number): void {
    this.router.navigate(['/messages'], {
      queryParams: { candidatureId }
    });
  }

  openPreview(fileUrl: string | null, label: string): void {
    const safeUrl = this.getPreviewUrl(fileUrl);
    if (!safeUrl) {
      this.statusError.set(`Impossible d'ouvrir ${label.toLowerCase()}.`);
      return;
    }
    this.previewUrl.set(safeUrl);
    this.previewTitle.set(label);
    document.body.classList.add('modal-open');
    window.addEventListener('keydown', this.keydownListener);
  }

  closePreview(): void {
    this.cleanupPreviewState();
  }

  private cleanupPreviewState(): void {
    window.removeEventListener('keydown', this.keydownListener);
    this.previewUrl.set(null);
    this.previewTitle.set(null);
    document.body.classList.remove('modal-open');
  }

  private getAbsoluteUrl(path: string | null): string | null {
    return this.candidatureService.resolveFileUrl(path);
  }

  updateStatus(status: CandidatureStatus): void {
    const selected = this.selectedCandidature();
    if (!selected) {
      return;
    }

    this.statusError.set(null);
    this.statusSuccess.set(null);
    this.updating.set(true);
    this.pendingStatus.set(status);

    this.candidatureService.updateCandidatureStatus(selected.id, status).subscribe({
      next: (updated) => {
        this.candidatures.update((current) =>
          current.map((item) => (item.id === updated.id ? updated : item))
        );
        this.selectedId.set(updated.id);
        this.statusSuccess.set(
          status === 'INTERESSE'
            ? 'Candidat marqué comme intéressé.'
            : status === 'NON_INTERESSE'
            ? 'Candidat marqué comme non intéressé.'
            : 'Statut mis à jour.'
        );
        this.updating.set(false);
        this.pendingStatus.set(null);
      },
      error: (err) => {
        const message = err?.error?.error ?? 'Impossible de mettre à jour le statut.';
        this.statusError.set(message);
        this.updating.set(false);
        this.pendingStatus.set(null);
      }
    });
  }
}

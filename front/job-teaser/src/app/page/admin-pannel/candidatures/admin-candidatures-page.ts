import { Component, OnInit, computed, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { AdminCandidature, AdminService } from '../../../services/admin-service';

@Component({
  selector: 'app-admin-candidatures-page',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './admin-candidatures-page.html',
  styleUrl: './admin-candidatures-page.css'
})
export class AdminCandidaturesPage implements OnInit {
  private readonly candidaturesSignal = signal<AdminCandidature[]>([]);
  readonly candidatures = computed(() => this.candidaturesSignal());

  loading = false;
  error: string | null = null;

  constructor(private adminService: AdminService) {}

  ngOnInit(): void {
    this.fetchCandidatures();
  }

  fetchCandidatures(): void {
    this.loading = true;
    this.error = null;

    this.adminService.getCandidatures().subscribe({
      next: (candidatures) => {
        this.candidaturesSignal.set(candidatures);
        this.loading = false;
      },
      error: () => {
        this.error = 'Unable to load candidatures. Please try again later.';
        this.loading = false;
      }
    });
  }

  trackByCandidatureId(_index: number, candidature: AdminCandidature): number {
    return candidature.id;
  }
}

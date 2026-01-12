import { Component, OnInit, signal, computed } from '@angular/core';
import { ActivatedRoute, Router, RouterModule } from '@angular/router';
import { CommonModule } from '@angular/common';
import { Job, JobService } from '../../../services/job-service';
import { ButtonComponent } from '../../../shared/components/button/button.component';
import { CandidatureService } from '../../../services/candidature-service';
import { AuthService } from '../../../services/auth-service';

@Component({
  selector: 'app-job-detail',
  standalone: true,
  imports: [CommonModule, RouterModule, ButtonComponent],
  templateUrl: './job-detail.html',
  styleUrl: './job-detail.css'
})
export class JobDetailPage implements OnInit {
  readonly job = signal<Job | null>(null);
  readonly loading = signal(true);
  readonly error = signal<string | null>(null);
  readonly cvFile = signal<File | null>(null);
  readonly coverLetterFile = signal<File | null>(null);
  readonly uploadError = signal<string | null>(null);
  readonly uploadSuccess = signal<string | null>(null);
  readonly submitting = signal(false);
  readonly canApply = computed(() => this.authService.getUserRole() === 'CANDIDAT');
  readonly isAuthenticated = computed(() => this.authService.isLoggedIn());

  constructor(
    private route: ActivatedRoute,
    private jobService: JobService,
    private candidatureService: CandidatureService,
    private authService: AuthService,
    private router: Router
  ) {}

  ngOnInit(): void {
    const id = Number(this.route.snapshot.paramMap.get('id'));
    if (!id) {
      this.error.set('Job not found.');
      this.loading.set(false);
      return;
    }

    this.jobService.getJobById(id).subscribe({
      next: (job) => {
        this.job.set(job);
        this.loading.set(false);
      },
      error: () => {
        this.error.set('Unable to load job details.');
        this.loading.set(false);
      }
    });
  }

  goBack(): void {
    this.router.navigate(['/jobs']);
  }

  onFileSelected(event: Event, type: 'cv' | 'coverLetter'): void {
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0] ?? null;
    this.assignFile(file, type);
    if (input) {
      input.value = '';
    }
  }

  onDrop(event: DragEvent, type: 'cv' | 'coverLetter'): void {
    event.preventDefault();
    const file = event.dataTransfer?.files?.[0] ?? null;
    this.assignFile(file, type);
  }

  onDragOver(event: DragEvent): void {
    event.preventDefault();
  }

  removeFile(type: 'cv' | 'coverLetter'): void {
    if (type === 'cv') {
      this.cvFile.set(null);
    } else {
      this.coverLetterFile.set(null);
    }
  }

  submitCandidature(): void {
    const job = this.job();
    if (!job) {
      this.uploadError.set('Impossible de soumettre la candidature sans offre.');
      return;
    }

    if (!this.isAuthenticated()) {
      this.uploadError.set('Vous devez être connecté pour candidater.');
      return;
    }

    if (!this.canApply()) {
      this.uploadError.set('Seuls les candidats peuvent postuler à une offre.');
      return;
    }

    const cv = this.cvFile();
    const coverLetter = this.coverLetterFile();

    if (!cv || !coverLetter) {
      this.uploadError.set('Merci de fournir un CV et une lettre de motivation.');
      return;
    }

    this.uploadError.set(null);
    this.uploadSuccess.set(null);
    this.submitting.set(true);

    this.candidatureService.submitApplication(job.id, cv, coverLetter).subscribe({
      next: (res) => {
        this.uploadSuccess.set(res.message ?? 'Votre candidature a bien été envoyée.');
        this.cvFile.set(null);
        this.coverLetterFile.set(null);
        this.submitting.set(false);
      },
      error: (err) => {
        const message = err?.error?.error ?? 'Impossible d\'envoyer votre candidature pour le moment.';
        this.uploadError.set(message);
        this.submitting.set(false);
      }
    });
  }

  private assignFile(file: File | null, type: 'cv' | 'coverLetter'): void {
    if (!file) {
      return;
    }

    this.uploadError.set(null);
    this.uploadSuccess.set(null);

    if (!this.isValidFile(file)) {
      this.uploadError.set('Format invalide. Seuls les fichiers PDF, DOC ou DOCX (max 5 Mo) sont acceptés.');
      return;
    }

    if (type === 'cv') {
      this.cvFile.set(file);
    } else {
      this.coverLetterFile.set(file);
    }
  }

  private isValidFile(file: File): boolean {
    const allowedExtensions = ['.pdf', '.doc', '.docx'];
    const ext = file.name.slice(file.name.lastIndexOf('.')).toLowerCase();
    const isAllowed = allowedExtensions.includes(ext);
    const isSizeValid = file.size <= 5 * 1024 * 1024;
    return isAllowed && isSizeValid;
  }
}

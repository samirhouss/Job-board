import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { AdminCategory, AdminCompany, AdminJob, AdminService } from '../../../services/admin-service';

@Component({
  selector: 'app-admin-jobs-page',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule],
  templateUrl: './admin-jobs-page.html',
  styleUrl: './admin-jobs-page.css'
})
export class AdminJobsPage implements OnInit {
  private readonly fb = inject(FormBuilder);
  private readonly jobsSignal = signal<AdminJob[]>([]);
  readonly jobs = computed(() => this.jobsSignal());
  readonly validatedJobs = computed(() => this.jobsSignal().filter((job) => job.isValidated));
  readonly pendingJobs = computed(() => this.jobsSignal().filter((job) => !job.isValidated));

  loading = false;
  error: string | null = null;
  detailError = signal<string | null>(null);
  banner = signal<{ message: string; type: 'success' | 'error' } | null>(null);
  selectedJobId = signal<number | null>(null);
  selectedJob = signal<AdminJob | null>(null);
  detailLoading = signal(false);
  approving = signal(false);
  readonly categories = signal<AdminCategory[]>([]);
  readonly companies = signal<AdminCompany[]>([]);
  metaError = signal<string | null>(null);
  metaLoading = signal(false);

  createModalOpen = signal(false);
  editModalOpen = signal(false);
  createSubmitting = signal(false);
  editSubmitting = signal(false);
  deleteSubmitting = signal(false);
  createError = signal<string | null>(null);
  editError = signal<string | null>(null);
  editingJobId = signal<number | null>(null);
  deleteModalOpen = signal(false);
  deleteTarget = signal<AdminJob | null>(null);

  readonly createForm = this.fb.group({
    title: ['', Validators.required],
    company_id: ['', Validators.required],
    category_id: ['', Validators.required],
    location: [''],
    salary: [''],
    duration: [''],
    remote: [''],
    foodTicket: [false],
    isValidated: [false],
    description: ['']
  });

  readonly editForm = this.fb.group({
    title: ['', Validators.required],
    company_id: ['', Validators.required],
    category_id: ['', Validators.required],
    location: [''],
    salary: [''],
    duration: [''],
    remote: [''],
    foodTicket: [false],
    isValidated: [false],
    description: ['']
  });

  constructor(private adminService: AdminService) {}

  ngOnInit(): void {
    this.fetchJobs();
    this.loadMetadata();
  }

  fetchJobs(): void {
    this.loading = true;
    this.error = null;

    this.adminService.getJobs().subscribe({
      next: (jobs) => {
        this.jobsSignal.set(jobs);
        this.loading = false;
      },
      error: () => {
        this.error = 'Unable to load jobs. Please try again later.';
        this.loading = false;
      }
    });
  }

  trackByJobId(_index: number, job: AdminJob): number {
    return job.id;
  }

  openJobDetail(job: AdminJob): void {
    if (this.selectedJobId() === job.id) {
      return;
    }
    this.selectedJobId.set(job.id);
    this.selectedJob.set(job);
    this.detailError.set(null);
    this.detailLoading.set(true);

    this.adminService.getJob(job.id).subscribe({
      next: (fullJob) => {
        this.selectedJob.set(fullJob);
        this.detailLoading.set(false);
      },
      error: (err) => {
        console.error('Failed to load job detail', err);
        this.detailLoading.set(false);
        this.detailError.set('Impossible de charger le détail de cette offre.');
      }
    });
  }

  closeJobDetail(): void {
    this.selectedJobId.set(null);
    this.selectedJob.set(null);
    this.detailError.set(null);
    this.approving.set(false);
  }

  approveJob(job: AdminJob): void {
    if (job.isValidated) {
      return;
    }

    this.approving.set(true);
    this.adminService.updateJob(job.id, { isValidated: true }).subscribe({
      next: () => {
        this.approving.set(false);
        this.setBanner('Offre validée avec succès.', 'success');
        this.closeJobDetail();
        this.fetchJobs();
      },
      error: () => {
        this.approving.set(false);
        this.setBanner('Erreur lors de la validation de l’offre.', 'error');
      }
    });
  }

  private setBanner(message: string, type: 'success' | 'error'): void {
    this.banner.set({ message, type });
    setTimeout(() => {
      this.banner.set(null);
    }, 4000);
  }

  openCreateModal(): void {
    this.createForm.reset({
      title: '',
      company_id: this.toFormValue(this.companies()[0]?.id),
      category_id: this.toFormValue(this.categories()[0]?.id),
      location: '',
      salary: '',
      duration: '',
      remote: '',
      foodTicket: false,
      isValidated: false,
      description: ''
    });
    this.createError.set(null);
    this.createModalOpen.set(true);
  }

  closeCreateModal(): void {
    this.createModalOpen.set(false);
    this.createSubmitting.set(false);
  }

  submitCreateForm(): void {
    if (this.createForm.invalid) {
      this.createForm.markAllAsTouched();
      return;
    }

    const payload = this.buildJobPayload(this.createForm.value, true);
    if (!payload) {
      this.createError.set('Merci de remplir tous les champs obligatoires.');
      return;
    }

    this.createError.set(null);
    this.createSubmitting.set(true);

    this.adminService.createJob(payload).subscribe({
      next: () => {
        this.createSubmitting.set(false);
        this.closeCreateModal();
        this.setBanner('Offre créée avec succès.', 'success');
        this.fetchJobs();
      },
      error: (err) => {
        this.createSubmitting.set(false);
        this.createError.set(err?.error?.error ?? 'Impossible de créer cette offre.');
      }
    });
  }

  openEditModal(job: AdminJob): void {
    this.editingJobId.set(job.id);
    this.editForm.patchValue({
      title: job.title ?? '',
      company_id: this.toFormValue(job.company_id ?? job.company?.id),
      category_id: this.toFormValue(job.category_id ?? job.category?.id),
      location: job.location ?? '',
      salary: this.toFormValue(job.salary),
      duration: this.toFormValue(job.duration),
      remote: this.toFormValue(job.remote),
      foodTicket: job.foodTicket ?? false,
      isValidated: job.isValidated ?? false,
      description: job.description ?? ''
    });
    this.editError.set(null);
    this.editModalOpen.set(true);
  }

  closeEditModal(): void {
    this.editModalOpen.set(false);
    this.editSubmitting.set(false);
    this.editingJobId.set(null);
  }

  submitEditForm(): void {
    const jobId = this.editingJobId();
    if (!jobId) {
      return;
    }

    if (this.editForm.invalid) {
      this.editForm.markAllAsTouched();
      return;
    }

    const payload = this.buildJobPayload(this.editForm.value, false);
    if (!payload) {
      this.editError.set('Merci de remplir tous les champs obligatoires.');
      return;
    }

    this.editSubmitting.set(true);
    this.editError.set(null);

    this.adminService.updateJob(jobId, payload).subscribe({
      next: () => {
        this.editSubmitting.set(false);
        this.closeEditModal();
        this.setBanner('Offre mise à jour avec succès.', 'success');
        this.closeJobDetail();
        this.fetchJobs();
      },
      error: (err) => {
        this.editSubmitting.set(false);
        this.editError.set(err?.error?.error ?? 'Impossible de mettre à jour cette offre.');
      }
    });
  }

  openDeleteModal(job: AdminJob): void {
    this.deleteTarget.set(job);
    this.deleteModalOpen.set(true);
  }

  closeDeleteModal(): void {
    this.deleteModalOpen.set(false);
    this.deleteTarget.set(null);
    this.deleteSubmitting.set(false);
  }

  confirmDeleteJob(): void {
    const job = this.deleteTarget();
    if (!job || this.deleteSubmitting()) {
      return;
    }

    this.deleteSubmitting.set(true);
    this.adminService.deleteJob(job.id).subscribe({
      next: () => {
        this.deleteSubmitting.set(false);
        this.closeDeleteModal();
        if (this.selectedJobId() === job.id) {
          this.closeJobDetail();
        }
        this.setBanner('Offre supprimée.', 'success');
        this.fetchJobs();
      },
      error: (err) => {
        this.deleteSubmitting.set(false);
        this.closeDeleteModal();
        this.setBanner(err?.error?.error ?? 'Erreur lors de la suppression.', 'error');
      }
    });
  }

  private loadMetadata(): void {
    this.metaLoading.set(true);
    this.metaError.set(null);

    this.adminService.getCompanies().subscribe({
      next: (companies) => {
        this.companies.set(companies);
      },
      error: () => {
        this.metaError.set('Impossible de charger les entreprises.');
      }
    });

    this.adminService.getCategories().subscribe({
      next: (categories) => {
        this.categories.set(categories);
      },
      error: () => {
        this.metaError.set('Impossible de charger les catégories.');
        this.metaLoading.set(false);
      },
      complete: () => {
        this.metaLoading.set(false);
      }
    });
  }

  private buildJobPayload(formValue: any, includeRequired: boolean) {
    const title = (formValue?.title ?? '').toString().trim();
    const companyControl = formValue?.company_id;
    const categoryControl = formValue?.category_id;

    if (includeRequired && (!title || !companyControl || !categoryControl)) {
      return null;
    }

    const company_id = this.parseOptionalNumber(companyControl);
    const category_id = this.parseOptionalNumber(categoryControl);

    if (includeRequired && (company_id === null || category_id === null)) {
      return null;
    }

    const payload: any = {
      title,
      company_id: company_id ?? undefined,
      category_id: category_id ?? undefined,
      description: this.normalizeText(formValue?.description),
      location: this.normalizeText(formValue?.location),
      salary: this.parseOptionalNumber(formValue?.salary),
      duration: this.parseOptionalNumber(formValue?.duration),
      remote: this.parseOptionalNumber(formValue?.remote),
      foodTicket: Boolean(formValue?.foodTicket),
      isValidated: Boolean(formValue?.isValidated)
    };

    if (!includeRequired) {
      // Allow company/category to be optional during edit if left empty
      if (company_id === null) {
        delete payload.company_id;
      }
      if (category_id === null) {
        delete payload.category_id;
      }
    }

    return payload;
  }

  private parseOptionalNumber(value: unknown): number | null {
    if (value === null || value === undefined || value === '') {
      return null;
    }
    const numeric = Number(value);
    return Number.isNaN(numeric) ? null : numeric;
  }

  private normalizeText(value: unknown): string | null {
    if (typeof value !== 'string') {
      return null;
    }
    const trimmed = value.trim();
    return trimmed ? trimmed : null;
  }

  private toFormValue(value: unknown): string {
    if (value === null || value === undefined) {
      return '';
    }
    return String(value);
  }
}

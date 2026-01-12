import { Component, OnInit, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ButtonComponent } from '../../../shared/components/button/button.component';
import { JobCategory, JobService } from '../../../services/job-service';

@Component({
  selector: 'app-create-job-page',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, ButtonComponent],
  templateUrl: './create-job-page.html',
  styleUrl: './create-job-page.css'
})
export class CreateJobPage implements OnInit {
  private readonly fb = inject(FormBuilder);
  private readonly jobService = inject(JobService);

  readonly categories = signal<JobCategory[]>([]);
  readonly categoriesLoading = signal(false);
  readonly submitting = signal(false);
  readonly successMessage = signal<string | null>(null);
  readonly errorMessage = signal<string | null>(null);

  jobForm = this.fb.group({
    title: ['', Validators.required],
    location: [''],
    duration: [''],
    salary: [''],
    remote: [''],
    foodTicket: [false],
    category_id: ['', Validators.required],
    description: ['']
  });

  ngOnInit(): void {
    this.loadCategories();
  }

  loadCategories(): void {
    this.categoriesLoading.set(true);
    this.jobService.getCategories().subscribe({
      next: (categories) => {
        this.categories.set(categories);
        this.categoriesLoading.set(false);
      },
      error: () => {
        this.categoriesLoading.set(false);
        this.errorMessage.set('Impossible de charger les catégories pour le moment.');
      }
    });
  }

  submit(): void {
    if (this.jobForm.invalid) {
      this.jobForm.markAllAsTouched();
      return;
    }

    const formValue = this.jobForm.value;
    const payload = {
      title: formValue.title?.trim() ?? '',
      description: this.normalizeText(formValue.description),
      location: this.normalizeText(formValue.location),
      salary: this.parseOptionalNumber(formValue.salary),
      duration: this.parseOptionalNumber(formValue.duration),
      remote: this.parseOptionalNumber(formValue.remote),
      foodTicket: formValue.foodTicket ?? false,
      category_id: Number(formValue.category_id)
    };

    this.submitting.set(true);
    this.successMessage.set(null);
    this.errorMessage.set(null);

    this.jobService.createJob(payload).subscribe({
      next: () => {
        this.submitting.set(false);
        this.successMessage.set('Votre offre a été créée. Elle sera visible une fois validée.');
        this.jobForm.reset({
          title: '',
          location: '',
          duration: '',
          salary: '',
          remote: '',
          foodTicket: false,
          category_id: '',
          description: ''
        });
      },
      error: (error) => {
        this.submitting.set(false);
        this.errorMessage.set(error?.error?.error ?? 'Une erreur est survenue lors de la création de l’offre.');
      }
    });
  }

  trackCategory(index: number, category: JobCategory): number {
    return category.id ?? index;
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
}

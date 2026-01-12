import { CommonModule } from '@angular/common';
import { Component, OnDestroy, OnInit, computed, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { Subscription } from 'rxjs';
import { ButtonComponent } from '../../shared/components/button/button.component';
import { Job, JobCategory, JobService } from '../../services/job-service';

@Component({
  selector: 'app-home-page',
  standalone: true,
  imports: [CommonModule, RouterLink, FormsModule, ButtonComponent],
  templateUrl: './home-page.html',
  styleUrl: './home-page.css'
})
export class HomePage implements OnInit, OnDestroy {
  readonly keyword = signal('');
  readonly selectedLocation = signal('all');
  readonly selectedCategory = signal('all');
  readonly selectedRemote = signal('all');

  readonly jobs = signal<Job[]>([]);
  readonly categories = signal<JobCategory[]>([]);
  readonly locations = signal<string[]>([]);
  readonly loading = signal(true);
  readonly error = signal<string | null>(null);

  readonly totalJobs = computed(() => this.jobs().length);
  readonly remoteReadyJobs = computed(
    () => this.jobs().filter((job) => (job.remote ?? 0) >= 3).length
  );
  readonly partnerCompanies = computed(
    () =>
      new Set(
        this.jobs()
          .map((job) => job.company?.name?.trim())
          .filter((name): name is string => !!name && name.length > 0)
      ).size
  );
  readonly highlightedCategories = computed(() =>
    this.categories()
      .slice()
      .sort((a, b) => (b.jobCount ?? 0) - (a.jobCount ?? 0))
      .slice(0, 4)
  );
  readonly remoteOptions = [
    { value: 'all', label: 'Type de travail' },
    { value: 'onsite', label: 'Présentiel' },
    { value: 'hybrid', label: 'Hybride' },
    { value: 'full', label: 'Télétravail complet' }
  ];

  private subscriptions: Subscription[] = [];

  constructor(private router: Router, private jobService: JobService) {}

  ngOnInit(): void {
    const jobsSub = this.jobService.getJobs().subscribe({
      next: (jobs) => {
        this.jobs.set(jobs);
        const uniqueLocations = Array.from(
          new Set(
            jobs
              .map((job) => job.location?.trim())
              .filter((loc): loc is string => !!loc && loc.length > 0)
          )
        ).sort((a, b) => a.localeCompare(b));
        this.locations.set(uniqueLocations);
        this.syncCategoriesFromJobs(jobs);
        this.loading.set(false);
      },
      error: () => {
        this.error.set('Impossible de charger les offres pour le moment.');
        this.loading.set(false);
      }
    });
    this.subscriptions.push(jobsSub);
  }

  ngOnDestroy(): void {
    this.subscriptions.forEach((sub) => sub.unsubscribe());
  }

  onSearchSubmit(event: Event): void {
    event.preventDefault();
    this.navigateToJobs(true);
  }

  updateKeyword(value: string): void {
    this.keyword.set(value);
  }

  updateLocation(value: string): void {
    this.selectedLocation.set(value);
  }

  updateCategory(value: string): void {
    this.selectedCategory.set(value);
  }

  updateRemote(value: string): void {
    this.selectedRemote.set(value);
  }

  navigateToJobs(applyFilters = false): void {
    const query: Record<string, string> = {};
    if (applyFilters) {
      const term = this.keyword().trim();
      if (term) {
        query['search'] = term;
      }
      const city = this.selectedLocation();
      if (city && city !== 'all') {
        query['city'] = city;
      }
      const category = this.selectedCategory();
      if (category && category !== 'all') {
        query['category'] = category;
      }
      const company = this.selectedLocation();
      if (company && company !== 'all') {
        query['company'] = company;
      }
      const remote = this.selectedRemote();
      if (remote && remote !== 'all') {
        query['remote'] = remote;
      }
      
    }
    this.router.navigate(['/jobs'], {
      queryParams: query,
      queryParamsHandling: 'merge'
    });
  }

  applyQuickCategory(category: JobCategory): void {
    if (!category?.name) {
      return;
    }
    this.selectedCategory.set(category.name);
    this.navigateToJobs(true);
  }

  resetFilters(): void {
    this.keyword.set('');
    this.selectedLocation.set('all');
    this.selectedCategory.set('all');
    this.selectedRemote.set('all');
  }

  private syncCategoriesFromJobs(jobs: Job[]): void {
    const map = new Map<string, JobCategory>();
    jobs.forEach((job) => {
      const categoryName = job.category?.name?.trim();
      if (!categoryName || categoryName.length === 0) {
        return;
      }
      const key = categoryName.toLowerCase();
      const existing = map.get(key);
      if (existing) {
        existing.jobCount = (existing.jobCount ?? 0) + 1;
        return;
      }
      map.set(key, {
        id: job.category?.id ?? job.category_id,
        name: categoryName,
        jobCount: 1
      });
    });
    this.categories.set(
      Array.from(map.values()).sort((a, b) => a.name.localeCompare(b.name))
    );
  }
}

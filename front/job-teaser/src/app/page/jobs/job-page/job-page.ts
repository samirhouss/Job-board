import { Component, OnInit, AfterViewInit, OnDestroy, ElementRef, ViewChild, computed, effect, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, ParamMap, Router } from '@angular/router';
import { Job, JobService } from '../../../services/job-service';
import { JobCard } from '../../../components/job-card/job-card';
import { ButtonComponent } from '../../../shared/components/button/button.component';
import { Subscription } from 'rxjs';

@Component({
  selector: 'app-job-page',
  imports: [CommonModule, FormsModule, JobCard, ButtonComponent],
  templateUrl: './job-page.html',
  styleUrl: './job-page.css',
  standalone: true
})
export class JobPage implements OnInit, AfterViewInit, OnDestroy {
  readonly jobs = signal<Job[]>([]);
  readonly loading = signal(true);
  readonly error = signal<string | null>(null);
  readonly searchTerm = signal('');
  readonly selectedCity = signal('all');
  readonly selectedCategory = signal('all');
  readonly selectedCompany = signal('all');
  readonly selectedRemote = signal('all');
  readonly pageSize = 6;
  readonly currentPage = signal(1);
  readonly totalPages = computed(() => Math.max(1, Math.ceil(this.filteredJobs().length / this.pageSize)));
  readonly hasActiveFilters = computed(
    () =>
      !!this.searchTerm().trim() ||
      this.selectedCity() !== 'all' ||
      this.selectedCategory() !== 'all' ||
      this.selectedCompany() !== 'all' ||
      this.selectedRemote() !== 'all'
  );

  readonly availableCities = computed(() =>
    Array.from(
      new Set(
        this.jobs()
          .map(job => job.location?.trim())
          .filter((location): location is string => !!location)
      )
    ).sort((a, b) => a.localeCompare(b))
  );

  readonly availableCategories = computed(() =>
    Array.from(
      new Set(
        this.jobs()
          .map(job => job.category?.name?.trim())
          .filter((category): category is string => !!category)
      )
    ).sort((a, b) => a.localeCompare(b))
  );

  readonly availableCompanies = computed(() =>
    Array.from(
      new Set(
        this.jobs()
          .map(job => job.company?.name?.trim())
          .filter((company): company is string => !!company)
      )
    ).sort((a, b) => a.localeCompare(b))
  );




  readonly filteredJobs = computed(() => {
    const term = this.searchTerm().trim().toLowerCase();
    const city = this.selectedCity();
    const category = this.selectedCategory();
    const company = this.selectedCompany();
    const remote = this.selectedRemote();

    return this.jobs().filter(job => {
      if (term) {
        const haystack = `${job.title ?? ''} ${job.company?.name ?? ''} ${job.location ?? ''}`.toLowerCase();
        if (!haystack.includes(term)) {
          return false;
        }
      }

      if (city !== 'all') {
        if ((job.location ?? '').toLowerCase() !== city.toLowerCase()) {
          return false;
        }
      }

      if (category !== 'all') {
        if ((job.category?.name ?? '').toLowerCase() !== category.toLowerCase()) {
          return false;
        }
      }

      if (company !== 'all') {
        if ((job.company?.name ?? '').toLowerCase() !== company.toLowerCase()) {
          return false;
        }
      }

      if (remote !== 'all') {
        if (this.getRemoteBucket(job) !== remote) {
          return false;
        }
      }

      return true;
    });
  });

  readonly paginatedJobs = computed(() => {
    const page = this.currentPage();
    const start = (page - 1) * this.pageSize;
    return this.filteredJobs().slice(start, start + this.pageSize);
  });

  private readonly pageGuard = effect(() => {
    const total = this.totalPages();
    const page = this.currentPage();
    const clamped = Math.min(Math.max(1, page), total);
    if (clamped !== page) {
      queueMicrotask(() => this.currentPage.set(clamped));
    }
  });

  @ViewChild('jobsGrid') private jobsGrid?: ElementRef<HTMLDivElement>;
  private paramsSubscription?: Subscription;

  readonly remoteOptions = [
    { value: 'all', label: 'Remote (any)' },
    { value: 'onsite', label: 'On-site only' },
    { value: 'hybrid', label: 'Hybrid' },
    { value: 'full', label: 'Full remote' }
  ];

  constructor(private jobService: JobService, private router: Router, private route: ActivatedRoute) {}

  ngOnInit(): void {
    this.applyQueryParams(this.route.snapshot.queryParamMap);
    this.paramsSubscription = this.route.queryParamMap.subscribe(params => {
      this.applyQueryParams(params);
    });

    this.jobService.getJobs().subscribe({
      next: (jobs) => {
        this.jobs.set(jobs);
        this.loading.set(false);
        queueMicrotask(() => this.playPageAnimation());
      },
      error: () => {
        this.error.set('Unable to load jobs right now. Please try again later.');
        this.loading.set(false);
      }
    });
  }

  ngAfterViewInit(): void {
    queueMicrotask(() => this.playPageAnimation());
  }

  ngOnDestroy(): void {
    this.paramsSubscription?.unsubscribe();
  }

  trackByJobId(_index: number, job: Job): number {
    return job.id;
  }

  openDetails(job: Job): void {
    this.router.navigate(['/jobs', job.id]);
  }

  updateSearch(term: string): void {
    this.searchTerm.set(term);
    this.goToPage(1);
  }

  updateCity(city: string): void {
    this.selectedCity.set(city);
    this.goToPage(1);
  }

  updateCategory(category: string): void {
    this.selectedCategory.set(category);
    this.goToPage(1);
  }

  updateCompany(company: string): void {
    this.selectedCompany.set(company);
    this.goToPage(1);
  }

  updateRemote(remote: string): void {
    this.selectedRemote.set(remote);
    this.goToPage(1);
  }

  clearFilters(): void {
    this.searchTerm.set('');
    this.selectedCity.set('all');
    this.selectedCategory.set('all');
    this.selectedCompany.set('all');
    this.selectedRemote.set('all');
    this.goToPage(1);
  }

  goToPage(page: number): void {
    const total = this.totalPages();
    const normalized = Math.min(Math.max(1, page), total);
    this.currentPage.set(normalized);
    queueMicrotask(() => this.playPageAnimation());
  }

  private getRemoteBucket(job: Job): 'onsite' | 'hybrid' | 'full' {
    const remote = job.remote;
    if (remote === null || remote === undefined || remote <= 0) {
      return 'onsite';
    }
    if (remote >= 5) {
      return 'full';
    }
    return 'hybrid';
  }

  private applyQueryParams(params: ParamMap): void {
    const search = params.get('search');
    const city = params.get('city');
    const category = params.get('category');
    const company = params.get('company');
    const remote = params.get('remote');

    this.searchTerm.set(search?.trim() ?? '');
    this.selectedCity.set(city && city.trim().length ? city.trim() : 'all');
    this.selectedCategory.set(category && category.trim().length ? category.trim() : 'all');
    this.selectedCompany.set(company && company.trim().length ? company.trim() : 'all');
    this.selectedRemote.set(remote && remote.trim().length ? remote.trim() : 'all');
  }

  private playPageAnimation(): void {
    const el = this.jobsGrid?.nativeElement;
    if (!el) {
      return;
    }
    el.classList.remove('jobs-grid--swipe');
    void el.offsetWidth;
    el.classList.add('jobs-grid--swipe');
    setTimeout(() => el.classList.remove('jobs-grid--swipe'), 350);
  }
}

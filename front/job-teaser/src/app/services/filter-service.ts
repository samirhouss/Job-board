import { Injectable, signal } from '@angular/core';
import { Router } from '@angular/router';
import { JobCategory, JobCompany } from './job-service';


@Injectable({
  providedIn: 'root'
})
export class CategoryFilterTs {
  readonly selectedCategory = signal('all');
  readonly selectedCompany = signal('all');

  constructor(private router: Router) {};

  applyQuickCategory(categories: JobCategory) {
    if (!categories?.name) {
      return;
    }

    this.selectedCategory.set(categories.name);
    this.navigateToJobsCategory(true);
  }

  navigateToJobsCategory(applyFilters = true): void {
    const query: Record<string, string> = {};
    if (applyFilters) {
      const category = this.selectedCategory();
      if (category && category !== 'all') {
        query['category'] = category;
      }
      this.router.navigate(['/jobs'], {
        queryParams: query,
        queryParamsHandling: 'merge'
      });

    }
  }

  applyQuickCompany(company: JobCompany) {
    if (!company?.name) {
      return;
    }

    this.selectedCompany.set(company.name);
    this.navigateToJobsCompany(true);
  }
  navigateToJobsCompany(applyFilters = true): void {
    const query: Record<string, string> = {};
    if (applyFilters) {
      const company = this.selectedCompany();
      if (company && company !== 'all') {
        query['company'] = company;
      }
      this.router.navigate(['/jobs'], {
        queryParams: query,
        queryParamsHandling: 'merge'
      });

    }
  }

}

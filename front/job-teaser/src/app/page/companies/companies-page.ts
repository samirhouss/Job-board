import { Component, OnInit, signal } from '@angular/core';
import { CompanyService } from '../../services/company-service';
import { CategoryFilterTs } from '../../services/filter-service';
import { CompanyCard } from '../../components/comapny-card/company-card';
import { Category } from "../../models/category.models";
import { JobCompany } from '../../services/job-service';
import { Company } from '../../models/company-models';


@Component({
  selector: 'app-category-page',
  imports: [CompanyCard],
  templateUrl: './companies-page.html',
  styleUrl: './companies-page.css',
  standalone: true,
})
export class CompanyPage implements OnInit {
  loading = false;
  error: string | null = null;
  public companies: Company[] = [];
  public companyName: string = '';
  readonly selectedCompany = signal('all');


  constructor(private companyService: CompanyService, private filtercategoryService: CategoryFilterTs) { }

  ngOnInit(): void {
    this.fetchCompanies();
  }

  fetchCompanies(): void {

    this.companyService.getCompanies().subscribe({
      next: (company: Company[]) => {
        this.companies = company;
        console.log('Category', this.companies);
      }
    });

  }

  redirectFilteredCompany(companies: JobCompany): void {
    this.filtercategoryService.applyQuickCompany(companies)
  }

}

import { Component, OnInit, computed, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { AdminCompany, AdminService } from '../../../services/admin-service';

@Component({
  selector: 'app-admin-companies-page',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './admin-companies-page.html',
  styleUrl: './admin-companies-page.css'
})
export class AdminCompaniesPage implements OnInit {
  private readonly companiesSignal = signal<AdminCompany[]>([]);
  readonly companies = computed(() => this.companiesSignal());

  loading = false;
  error: string | null = null;
  banner = signal<{ message: string; type: 'success' | 'error' } | null>(null);
  createModalOpen = signal(false);
  editModalOpen = signal(false);
  deleteModalOpen = signal(false);
  createSubmitting = signal(false);
  editSubmitting = signal(false);
  deleteSubmitting = signal(false);
  createFormName = '';
  createFormDescription = '';
  editFormName = '';
  editFormDescription = '';
  editingCompany: AdminCompany | null = null;
  deletingCompany: AdminCompany | null = null;

  constructor(private adminService: AdminService) {}

  ngOnInit(): void {
    this.fetchCompanies();
  }

  fetchCompanies(): void {
    this.loading = true;
    this.error = null;

    this.adminService.getCompanies().subscribe({
      next: (companies) => {
        this.companiesSignal.set(companies);
        this.loading = false;
      },
      error: () => {
        this.error = 'Unable to load companies. Please try again later.';
        this.loading = false;
      }
    });
  }

  trackByCompanyId(_index: number, company: AdminCompany): number {
    return company.id;
  }

  openCreateModal(): void {
    this.createFormName = '';
    this.createFormDescription = '';
    this.createSubmitting.set(false);
    this.createModalOpen.set(true);
  }

  closeCreateModal(): void {
    this.createModalOpen.set(false);
    this.createSubmitting.set(false);
    this.createFormName = '';
    this.createFormDescription = '';
  }

  submitCreate(): void {
    const name = this.createFormName.trim();
    const description = this.createFormDescription.trim();
    if (!name || !description) {
      return;
    }

    this.createSubmitting.set(true);
    this.adminService.createCompany({
      name,
      description
    }).subscribe({
      next: () => {
        this.createSubmitting.set(false);
        this.closeCreateModal();
        this.fetchCompanies();
        this.setBanner('Company created successfully.', 'success');
      },
      error: () => {
        this.createSubmitting.set(false);
        this.setBanner('Failed to create company.', 'error');
      }
    });
  }

  openEditModal(company: AdminCompany): void {
    this.editingCompany = company;
    this.editFormName = company.name;
    this.editFormDescription = company.description ?? '';
    this.editSubmitting.set(false);
    this.editModalOpen.set(true);
  }

  closeEditModal(): void {
    this.editModalOpen.set(false);
    this.editSubmitting.set(false);
    this.editingCompany = null;
    this.editFormName = '';
    this.editFormDescription = '';
  }

  submitEdit(): void {
    const company = this.editingCompany;
    if (!company) {
      return;
    }

    const name = this.editFormName.trim();
    const description = this.editFormDescription.trim();
    if (!name || !description) {
      return;
    }

    this.editSubmitting.set(true);
    this.adminService.updateCompany(company.id, {
      name,
      description
    }).subscribe({
      next: () => {
        this.editSubmitting.set(false);
        this.closeEditModal();
        this.fetchCompanies();
        this.setBanner('Company updated successfully.', 'success');
      },
      error: () => {
        this.editSubmitting.set(false);
        this.setBanner('Failed to update company.', 'error');
      }
    });
  }

  openDeleteModal(company: AdminCompany): void {
    this.deletingCompany = company;
    this.deleteSubmitting.set(false);
    this.deleteModalOpen.set(true);
  }

  closeDeleteModal(): void {
    this.deleteModalOpen.set(false);
    this.deleteSubmitting.set(false);
    this.deletingCompany = null;
  }

  confirmDelete(): void {
    const company = this.deletingCompany;
    if (!company || this.deleteSubmitting()) {
      return;
    }

    this.deleteSubmitting.set(true);
    this.adminService.deleteCompany(company.id).subscribe({
      next: () => {
        this.deleteSubmitting.set(false);
        this.closeDeleteModal();
        this.fetchCompanies();
        this.setBanner('Company deleted.', 'success');
      },
      error: () => {
        this.deleteSubmitting.set(false);
        this.closeDeleteModal();
        this.setBanner('Failed to delete company.', 'error');
      }
    });
  }

  private setBanner(message: string, type: 'success' | 'error'): void {
    this.banner.set({ message, type });
    setTimeout(() => {
      this.banner.set(null);
    }, 4000);
  }
}

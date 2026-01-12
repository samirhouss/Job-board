import { Component, OnInit, computed, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { AdminService, AdminUser, AdminCreateUserPayload } from '../../../services/admin-service';
import { AdminCompany } from '../../../services/admin-service';

@Component({
  selector: 'app-admin-users-page',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './admin-users-page.html',
  styleUrl: './admin-users-page.css'
})
export class AdminUsersPage implements OnInit {
  private readonly usersSignal = signal<AdminUser[]>([]);
  readonly searchTerm = signal('');
  readonly roles: string[] = ['ADMIN', 'RECRUTEUR', 'CANDIDAT'];
  readonly companies = signal<AdminCompany[]>([]);
  companyLoadError: string | null = null;
  readonly selectedUserIds = signal<Set<number>>(new Set());
  readonly selectAllChecked = signal(false);

  readonly filteredUsers = computed(() => {
    const term = this.searchTerm().toLowerCase().trim();
    if (!term) {
      return this.usersSignal();
    }
    return this.usersSignal().filter((user) => {
      const haystack = [
        user.firstname,
        user.lastname,
        user.email,
        user.role ?? ''
      ]
        .join(' ')
        .toLowerCase();
      return haystack.includes(term);
    });
  });

  loading = false;
  error: string | null = null;
  actionMessage: string | null = null;

  isCreateModalOpen = false;
  isEditModalOpen = false;
  createSubmitting = false;
  editSubmitting = false;
  createFormError: string | null = null;
  editFormError: string | null = null;

  selectedUser: AdminUser | null = null;

  createForm: {
    firstname: string;
    lastname: string;
    email: string;
    password: string;
    role: string;
    company_id: string;
  } = this.getDefaultCreateForm();

  editForm: {
    firstname: string;
    lastname: string;
    email: string;
    role: string;
    company_id: string;
  } = this.getDefaultEditForm();

  constructor(private adminService: AdminService) {}

  ngOnInit(): void {
    this.fetchUsers();
    this.loadCompanies();
  }

  fetchUsers(successMessage?: string): void {
    this.loading = true;
    this.error = null;

    this.adminService.getUsers().subscribe({
      next: (users) => {
        this.usersSignal.set(users.map((user) => this.normalizeUser(user)));
        this.clearSelection();
        this.loading = false;
        if (successMessage) {
          this.setActionMessage(successMessage);
        }
      },
      error: () => {
        this.error = 'Unable to load users right now. Please try again later.';
        this.loading = false;
      }
    });
  }

  setActionMessage(message: string): void {
    this.actionMessage = message;
    setTimeout(() => {
      this.actionMessage = null;
    }, 4000);
  }

  getDefaultCreateForm() {
    return {
      firstname: '',
      lastname: '',
      email: '',
      password: '',
      role: '',
      company_id: ''
    };
  }

  getDefaultEditForm() {
    return {
      firstname: '',
      lastname: '',
      email: '',
      role: '',
      company_id: ''
    };
  }

  openCreateModal(): void {
    this.createForm = this.getDefaultCreateForm();
    this.createFormError = null;
    this.isCreateModalOpen = true;
  }

  closeCreateModal(): void {
    this.isCreateModalOpen = false;
    this.createSubmitting = false;
  }

  submitCreateForm(): void {
    const { firstname, lastname, email, password, role, company_id } = this.createForm;

    if (!firstname.trim() || !lastname.trim() || !email.trim() || !password.trim()) {
      this.createFormError = 'Firstname, lastname, email and password are required.';
      return;
    }

    this.createFormError = null;
    this.createSubmitting = true;

    const companyValue = company_id.trim();
    let parsedCompanyId: number | undefined;
    if (companyValue) {
      const numericValue = Number(companyValue);
      if (Number.isNaN(numericValue)) {
        this.createFormError = 'Company ID must be a number.';
        this.createSubmitting = false;
        return;
      }
      parsedCompanyId = numericValue;
    }

    const payload: AdminCreateUserPayload = {
      firstname: firstname.trim(),
      lastname: lastname.trim(),
      email: email.trim(),
      password: password.trim(),
      role: role ? role : null,
      company_id: parsedCompanyId
    };

    this.adminService.createUser(payload).subscribe({
      next: () => {
        this.createSubmitting = false;
        this.closeCreateModal();
        this.fetchUsers('User created successfully.');
      },
      error: (err) => {
        this.createSubmitting = false;
        this.createFormError = err?.error?.error ?? 'Failed to create user. Please try again.';
      }
    });
  }

  openEditModal(user: AdminUser): void {
    this.selectedUser = this.normalizeUser(user);
    this.editForm = {
      firstname: this.selectedUser.firstname ?? '',
      lastname: this.selectedUser.lastname ?? '',
      email: this.selectedUser.email ?? '',
      role: this.selectedUser.role ?? '',
      company_id: this.selectedUser.company_id ? String(this.selectedUser.company_id) : ''
    };
    this.editFormError = null;
    this.isEditModalOpen = true;
  }

  closeEditModal(): void {
    this.isEditModalOpen = false;
    this.editSubmitting = false;
    this.selectedUser = null;
  }

  submitEditForm(): void {
    if (!this.selectedUser) {
      return;
    }

    const { firstname, lastname, email, role, company_id } = this.editForm;

    if (!firstname.trim() || !lastname.trim() || !email.trim()) {
      this.editFormError = 'Firstname, lastname and email are required.';
      return;
    }

    this.editFormError = null;
    this.editSubmitting = true;

    const companyValue = company_id.trim();
    let parsedCompanyId: number | null = null;
    if (companyValue) {
      const numericValue = Number(companyValue);
      if (Number.isNaN(numericValue)) {
        this.editFormError = 'Company ID must be a number.';
        this.editSubmitting = false;
        return;
      }
      parsedCompanyId = numericValue;
    }

    const payload: Partial<AdminUser> = {
      firstname: firstname.trim(),
      lastname: lastname.trim(),
      email: email.trim(),
      role: role ? role : null,
      company_id: parsedCompanyId
    };

    this.adminService.updateUser(this.selectedUser.id, payload).subscribe({
      next: () => {
        this.editSubmitting = false;
        this.closeEditModal();
        this.fetchUsers('User updated successfully.');
      },
      error: (err) => {
        this.editSubmitting = false;
        this.editFormError = err?.error?.error ?? 'Failed to update user. Please try again.';
      }
    });
  }

  onDeleteUser(user: AdminUser): void {
    const confirmed = window.confirm(`Delete ${user.firstname} ${user.lastname}?`);
    if (!confirmed) {
      return;
    }

    this.loading = true;
    this.adminService.deleteUser(user.id).subscribe({
      next: () => {
        this.fetchUsers('User deleted successfully.');
      },
      error: () => {
        this.actionMessage = null;
        this.error = 'Failed to delete user. Please try again.';
        this.loading = false;
      }
    });
  }

  onSearch(term: string): void {
    this.searchTerm.set(term);
  }

  trackByUserId(_index: number, user: AdminUser): number {
    return user.id;
  }

  getInitials(user: AdminUser): string {
    return `${user.firstname?.[0] ?? ''}${user.lastname?.[0] ?? ''}`.toUpperCase();
  }

  private normalizeUser(user: AdminUser): AdminUser {
    return {
      ...user,
      profile_picture: this.adminService.resolveProfilePicture(user.profile_picture ?? null)
    };
  }

  private loadCompanies(): void {
    this.adminService.getCompanies().subscribe({
      next: (companies) => {
        this.companies.set(companies);
        this.companyLoadError = null;
      },
      error: () => {
        this.companyLoadError = 'Unable to load companies list.';
      }
    });
  }

  toggleSelectAll(checked: boolean): void {
    this.selectAllChecked.set(checked);
    if (checked) {
      const ids = new Set(this.filteredUsers().map((user) => user.id));
      this.selectedUserIds.set(ids);
    } else {
      this.selectedUserIds.set(new Set());
    }
  }

  isSelected(userId: number): boolean {
    return this.selectedUserIds().has(userId);
  }

  toggleUser(userId: number, checked: boolean): void {
    const updated = new Set(this.selectedUserIds());
    if (checked) {
      updated.add(userId);
    } else {
      updated.delete(userId);
    }
    this.selectedUserIds.set(updated);
    const total = this.filteredUsers().length;
    this.selectAllChecked.set(total > 0 && updated.size === total);
  }

  private clearSelection(): void {
    this.selectedUserIds.set(new Set());
    this.selectAllChecked.set(false);
  }
}

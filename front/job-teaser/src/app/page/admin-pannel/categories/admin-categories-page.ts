import { Component, OnInit, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { AdminCategory, AdminService } from '../../../services/admin-service';

@Component({
  selector: 'app-admin-categories-page',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './admin-categories-page.html',
  styleUrl: './admin-categories-page.css'
})
export class AdminCategoriesPage implements OnInit {
  categories = signal<AdminCategory[]>([]);
  loading = false;
  error: string | null = null;
  isSubmitting = false;

  newCategory = signal({ name: '', description: '' });
  banner = signal<{ message: string; type: 'success' | 'error' } | null>(null);
  editModalOpen = signal(false);
  editCategoryId = signal<number | null>(null);
  editCategoryName = signal('');
  editSubmitting = signal(false);
  deleteSubmittingId = signal<number | null>(null);
  deleteModalOpen = signal(false);
  deleteTarget = signal<AdminCategory | null>(null);

  constructor(private adminService: AdminService) {}

  ngOnInit(): void {
    this.fetchCategories();
  }

  onCategoryChange(field: 'name' | 'description', value: string): void {
    this.newCategory.update((current) => ({
      ...current,
      [field]: value
    }));
  }

  fetchCategories(): void {
    this.loading = true;
    this.error = null;

    this.adminService.getCategories().subscribe({
      next: (categories) => {
        this.categories.set(categories);
        this.loading = false;
      },
      error: () => {
        this.error = 'Unable to load categories. Please try again later.';
        this.loading = false;
      }
    });
  }

  submitCategory(): void {
    const payload = this.newCategory();
    if (!payload.name.trim()) {
      return;
    }

    this.isSubmitting = true;
    this.adminService.createCategory(payload).subscribe({
      next: () => {
        this.newCategory.set({ name: '', description: '' });
        this.isSubmitting = false;
        this.fetchCategories();
        this.setBanner('Category created successfully.', 'success');
      },
      error: () => {
        this.isSubmitting = false;
        this.setBanner('Failed to create category.', 'error');
      }
    });
  }

  trackByCategoryId(_index: number, category: AdminCategory): number {
    return category.id;
  }

  openEditModal(category: AdminCategory): void {
    this.editCategoryId.set(category.id);
    this.editCategoryName.set(category.name);
    this.editModalOpen.set(true);
  }

  closeEditModal(): void {
    this.editModalOpen.set(false);
    this.editSubmitting.set(false);
    this.editCategoryId.set(null);
    this.editCategoryName.set('');
  }

  submitEditCategory(): void {
    const categoryId = this.editCategoryId();
    const name = this.editCategoryName().trim();
    if (!categoryId || !name) {
      return;
    }

    this.editSubmitting.set(true);
    this.adminService.updateCategory(categoryId, { name }).subscribe({
      next: () => {
        this.editSubmitting.set(false);
        this.closeEditModal();
        this.fetchCategories();
        this.setBanner('Category updated successfully.', 'success');
      },
      error: () => {
        this.editSubmitting.set(false);
        this.setBanner('Failed to update category.', 'error');
      }
    });
  }

  openDeleteModal(category: AdminCategory): void {
    this.deleteTarget.set(category);
    this.deleteModalOpen.set(true);
  }

  closeDeleteModal(): void {
    this.deleteModalOpen.set(false);
    this.deleteTarget.set(null);
    this.deleteSubmittingId.set(null);
  }

  confirmDeleteCategory(): void {
    const category = this.deleteTarget();
    if (!category || this.deleteSubmittingId() === category.id) {
      return;
    }

    this.deleteSubmittingId.set(category.id);
    this.adminService.deleteCategory(category.id).subscribe({
      next: () => {
        this.deleteSubmittingId.set(null);
        this.closeDeleteModal();
        this.fetchCategories();
        this.setBanner('Category deleted.', 'success');
      },
      error: () => {
        this.deleteSubmittingId.set(null);
        this.closeDeleteModal();
        this.setBanner('Failed to delete category.', 'error');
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

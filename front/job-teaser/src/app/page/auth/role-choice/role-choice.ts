import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { ButtonComponent } from '../../../shared/components/button/button.component';
import { AuthService } from '../../../services/auth-service';
import { ServiceApi } from '../../../services/service-api';

type RoleStage = 'choice' | 'company' | 'success';

@Component({
  selector: 'app-role-choice',
  imports: [CommonModule, FormsModule, ButtonComponent],
  templateUrl: './role-choice.html',
  styleUrl: './role-choice.css',
  standalone: true
})
export class RoleChoice {
  selectedRole: 'candidat' | 'recruteur' | null = null;
  isLoading = false;
  stage: RoleStage = 'choice';
  companyForm = {
    name: '',
    description: ''
  };
  companySubmitting = false;
  companyError: string | null = null;

  constructor(
    private router: Router,
    private authService: AuthService,
    private api: ServiceApi
  ) {}

  selectRole(role: 'candidat' | 'recruteur') {
    this.selectedRole = role;
  }

  confirmRole() {
    if (!this.selectedRole || this.stage !== 'choice') {
      return;
    }

    this.isLoading = true;
    const roleValue = this.selectedRole === 'candidat' ? 'CANDIDAT' : 'RECRUTEUR';

    this.authService.updateRole(roleValue).subscribe({
      next: (response: any) => {
        if (response?.token) {
          localStorage.setItem('token', response.token);
        }

        this.isLoading = false;

        if (roleValue === 'RECRUTEUR') {
          this.stage = 'company';
          this.resetCompanyForm();
        } else {
          this.router.navigate(['/']);
        }
      },
      error: (error) => {
        console.error('Failed to update role:', error);
        this.isLoading = false;
      }
    });
  }

  submitCompanyForm() {
    const name = this.companyForm.name.trim();
    const description = this.companyForm.description.trim();

    if (!name || !description) {
      this.companyError = 'Merci de renseigner le nom de l’entreprise et une description.';
      return;
    }

    this.companyError = null;
    this.companySubmitting = true;

    this.api.post('company/add-company', { name, description }).subscribe({
      next: () => {
        this.companySubmitting = false;
        this.stage = 'success';
      },
      error: (error) => {
        this.companySubmitting = false;
        this.companyError = error?.error?.error ?? 'Impossible d’enregistrer l’entreprise pour le moment.';
      }
    });
  }

  changeRoleSelection() {
    this.stage = 'choice';
    this.selectedRole = null;
  }

  finishFlow() {
    this.router.navigate(['/']);
  }

  private resetCompanyForm() {
    this.companyForm = {
      name: '',
      description: ''
    };
    this.companyError = null;
    this.companySubmitting = false;
  }
}

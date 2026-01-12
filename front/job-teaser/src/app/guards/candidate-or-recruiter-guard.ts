import { inject } from '@angular/core';
import { CanActivateFn } from '@angular/router';
import { AuthService } from '../services/auth-service';

export const candidateOrRecruiterGuard: CanActivateFn = () => {
  const authService = inject(AuthService);

  if (!authService.isLoggedIn()) {
    return false;
  }

  const role = authService.getUserRole();
  return role === 'CANDIDAT' || role === 'RECRUTEUR';
};

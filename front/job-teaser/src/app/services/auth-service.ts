import { Injectable } from '@angular/core';
import { BehaviorSubject, Observable, tap, map, of, catchError } from 'rxjs';
import { ServiceApi } from './service-api';
import { LoginData, RegisterData } from '../models/auth.models';

export interface LoginResponse {
  token: string;
  refreshToken: string;
}

@Injectable({
  providedIn: 'root'
})
export class AuthService {
  private readonly tokenKey = 'token';
  private readonly refreshKey = 'refreshToken';
  private loggedInSubject = new BehaviorSubject<boolean>(!!localStorage.getItem(this.tokenKey));
  isLoggedIn$ = this.loggedInSubject.asObservable();

  constructor(private api: ServiceApi) {}

  login(credentials: LoginData): Observable<LoginResponse> {
    return this.api.post<LoginResponse>('auth/login', credentials).pipe(
      tap(res => {
        localStorage.setItem(this.tokenKey, res.token);
        localStorage.setItem(this.refreshKey, res.refreshToken);
        this.loggedInSubject.next(true);
      })
    );
  }

  register(data: RegisterData): Observable<unknown> {
    return this.api.post('auth/register', data);
  }

  logout(): void {
    localStorage.removeItem(this.tokenKey);
    localStorage.removeItem(this.refreshKey);
    this.loggedInSubject.next(false);
  }

  hasRefreshToken(): boolean {
    return !!localStorage.getItem(this.refreshKey);
  }

  getToken(): string | null {
    return localStorage.getItem(this.tokenKey);
  }

  private isTokenExpired(token: string): boolean {
    try {
      const payload = JSON.parse(atob(token.split('.')[1]));
      if (!payload.exp) return false;
      return Date.now() >= payload.exp * 1000;
    } catch {
      return true;
    }
  }

  isAccessTokenExpired(): boolean {
    const token = this.getToken();
    return token ? this.isTokenExpired(token) : true;
  }

  isLoggedIn(): boolean {
    const token = this.getToken();
    if (!token) return false;
    if (this.isTokenExpired(token)) {
      localStorage.removeItem(this.tokenKey);
      return false;
    }
    return true;
  }

  getUserId(): number | null {
    const token = this.getToken();
    if (!token || this.isTokenExpired(token)) return null;
    try {
      const payload = JSON.parse(atob(token.split('.')[1]));
      return payload.id ?? null;
    } catch {
      return null;
    }
  }

  getUserRole(): string | null {
    const token = this.getToken();
    if (!token || this.isTokenExpired(token)) return null;
    try {
      const payload = JSON.parse(atob(token.split('.')[1]));
      return payload.role ?? null;
    } catch {
      return null;
    }
  }

  updateRole(role: string): Observable<any> {
    return this.api.put('users/me/role', { role });
  }
}

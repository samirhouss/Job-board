import { Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { ServiceApi } from './service-api';

export interface AdminUser {
  id: number;
  firstname: string;
  lastname: string;
  email: string;
  role: string | null;
  company_id: number | null;
  profile_picture?: string | null;
  created_at: string;
  company?: AdminCompany | null;
}

export interface AdminJob {
  id: number;
  company_id: number;
  category_id: number;
  title: string;
  description?: string | null;
  location?: string | null;
  salary?: number | null;
  duration?: number | null;
  remote?: number | null;
  foodTicket?: boolean;
  isValidated?: boolean;
  company?: AdminCompany;
  category?: AdminCategory;
}

export interface AdminCompany {
  id: number;
  name: string;
  description: string;
  jobs?: AdminJob[];
  created_at?: string;
  updated_at?: string;
}

export interface AdminCategory {
  id: number;
  name: string;
  description?: string | null;
  jobs?: AdminJob[];
}

export interface AdminCandidature {
  id: number;
  user_id: number;
  job_id: number;
  cover_letter?: string | null;
  status?: string | null;
  user?: AdminUser;
  job?: AdminJob;
}

export interface AdminMessage {
  id: number;
  user_id: number;
  candidature_id: number;
  content: string;
  sender?: AdminUser;
  candidature?: AdminCandidature;
}

export interface AdminStats {
  totalUsers: number;
  totalJobs: number;
  totalCompanies: number;
  totalCandidatures: number;
  totalCategories: number;
  totalMessages: number;
}

interface MutationResponse<T> {
  message: string;
  [key: string]: T | string;
}

export interface AdminCreateUserPayload {
  firstname: string;
  lastname: string;
  email: string;
  password: string;
  role?: string | null;
  company_id?: number | null;
}

@Injectable({
  providedIn: 'root'
})
export class AdminService {
  private readonly basePath = 'admin';

  constructor(private api: ServiceApi) {}

  getUsers(): Observable<AdminUser[]> {
    return this.api.get<AdminUser[]>(`${this.basePath}/users`);
  }

  resolveProfilePicture(path: string | null): string | null {
    return this.api.resolveStaticUrl(path);
  }

  createUser(payload: AdminCreateUserPayload): Observable<MutationResponse<AdminUser>> {
    return this.api.post<MutationResponse<AdminUser>>(`${this.basePath}/users`, payload);
  }

  getUser(id: number): Observable<AdminUser> {
    return this.api.get<AdminUser>(`${this.basePath}/users/${id}`);
  }

  updateUser(id: number, payload: Partial<AdminUser>): Observable<MutationResponse<AdminUser>> {
    return this.api.put<MutationResponse<AdminUser>>(`${this.basePath}/users/${id}`, payload);
  }

  deleteUser(id: number): Observable<MutationResponse<unknown>> {
    return this.api.delete<MutationResponse<unknown>>(`${this.basePath}/users/${id}`);
  }

  getJobs(): Observable<AdminJob[]> {
    return this.api.get<AdminJob[]>(`${this.basePath}/jobs`);
  }

  createJob(payload: Partial<AdminJob> & { title: string; company_id: number; category_id: number }): Observable<MutationResponse<AdminJob>> {
    return this.api.post<MutationResponse<AdminJob>>(`${this.basePath}/jobs`, payload);
  }

  getJob(id: number): Observable<AdminJob> {
    return this.api.get<AdminJob>(`${this.basePath}/jobs/${id}`);
  }

  updateJob(id: number, payload: Partial<AdminJob>): Observable<MutationResponse<AdminJob>> {
    return this.api.put<MutationResponse<AdminJob>>(`${this.basePath}/jobs/${id}`, payload);
  }

  deleteJob(id: number): Observable<MutationResponse<unknown>> {
    return this.api.delete<MutationResponse<unknown>>(`${this.basePath}/jobs/${id}`);
  }

  getCompanies(): Observable<AdminCompany[]> {
    return this.api.get<AdminCompany[]>(`${this.basePath}/companies`);
  }

  createCompany(payload: Partial<AdminCompany> & { name: string; description: string }): Observable<MutationResponse<AdminCompany>> {
    return this.api.post<MutationResponse<AdminCompany>>(`${this.basePath}/companies`, payload);
  }

  updateCompany(id: number, payload: Partial<AdminCompany>): Observable<MutationResponse<AdminCompany>> {
    return this.api.put<MutationResponse<AdminCompany>>(`${this.basePath}/companies/${id}`, payload);
  }

  deleteCompany(id: number): Observable<MutationResponse<unknown>> {
    return this.api.delete<MutationResponse<unknown>>(`${this.basePath}/companies/${id}`);
  }

  getCategories(): Observable<AdminCategory[]> {
    return this.api.get<AdminCategory[]>(`${this.basePath}/categories`);
  }

  createCategory(payload: Partial<AdminCategory>): Observable<MutationResponse<AdminCategory>> {
    return this.api.post<MutationResponse<AdminCategory>>(`${this.basePath}/categories`, payload);
  }

  updateCategory(id: number, payload: Partial<AdminCategory>): Observable<MutationResponse<AdminCategory>> {
    return this.api.put<MutationResponse<AdminCategory>>(`${this.basePath}/categories/${id}`, payload);
  }

  deleteCategory(id: number): Observable<MutationResponse<unknown>> {
    return this.api.delete<MutationResponse<unknown>>(`${this.basePath}/categories/${id}`);
  }

  getCandidatures(): Observable<AdminCandidature[]> {
    return this.api.get<AdminCandidature[]>(`${this.basePath}/candidatures`);
  }

  updateCandidature(id: number, payload: Partial<AdminCandidature>): Observable<MutationResponse<AdminCandidature>> {
    return this.api.put<MutationResponse<AdminCandidature>>(`${this.basePath}/candidatures/${id}`, payload);
  }

  deleteCandidature(id: number): Observable<MutationResponse<unknown>> {
    return this.api.delete<MutationResponse<unknown>>(`${this.basePath}/candidatures/${id}`);
  }

  getMessages(): Observable<AdminMessage[]> {
    return this.api.get<AdminMessage[]>(`${this.basePath}/messages`);
  }

  deleteMessage(id: number): Observable<MutationResponse<unknown>> {
    return this.api.delete<MutationResponse<unknown>>(`${this.basePath}/messages/${id}`);
  }

  getStats(): Observable<AdminStats> {
    return this.api.get<AdminStats>(`${this.basePath}/stats`);
  }
}

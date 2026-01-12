import { Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { ServiceApi } from './service-api';

export interface JobCategory {
  id: number;
  name: string;
  description?: string | null;
  jobCount?: number;
}

export interface JobCompany {
  id: number;
  name: string;
  description?: string | null;
  jobCount?: number;
}

export interface Job {
  id: number;
  title: string;
  description?: string | null;
  location?: string | null;
  salary?: number | null;
  duration?: number | null;
  remote?: number | null;
  foodTicket?: boolean;
  isValidated?: boolean;
  company_id: number;
  category_id: number;
  company?: JobCompany | null;
  category?: JobCategory | null;
}

export interface CreateJobPayload {
  title: string;
  description?: string | null;
  location?: string | null;
  salary?: number | null;
  duration?: number | null;
  remote?: number | null;
  foodTicket?: boolean;
  category_id: number;
}

export interface CreateJobResponse {
  message: string;
  job: unknown;
}

@Injectable({
  providedIn: 'root'
})
export class JobService {
  constructor(private api: ServiceApi) {}

  getCategories(): Observable<JobCategory[]> {
    return this.api.get<JobCategory[]>('category/get-category');
  }

  createJob(payload: CreateJobPayload): Observable<CreateJobResponse> {
    return this.api.post<CreateJobResponse>('jobs', payload);
  }

  getJobs(includePending = false): Observable<Job[]> {
    const endpoint = includePending ? 'jobs?includePending=true' : 'jobs';
    return this.api.get<Job[]>(endpoint);
  }

  getJobById(id: number): Observable<Job> {
    return this.api.get<Job>(`jobs/${id}`);
  }
}

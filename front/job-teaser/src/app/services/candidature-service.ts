import { Injectable } from '@angular/core';
import { map, Observable } from 'rxjs';
import { ServiceApi } from './service-api';

export type CandidatureStatus = 'EN_ATTENTE' | 'INTERESSE' | 'NON_INTERESSE';

export interface CandidatureUser {
  id: number;
  firstname: string;
  lastname: string;
  email: string;
}

export interface CandidatureJob {
  id: number;
  title: string;
  location: string | null;
  company: {
    id: number;
    name: string;
  } | null;
}

export interface Candidature {
  id: number;
  status: CandidatureStatus;
  cv_url: string | null;
  cover_letter_url: string | null;
  cv_path: string | null;
  cover_letter_path: string | null;
  job: CandidatureJob | null;
  user: CandidatureUser | null;
  created_at?: string | null;
}

interface CreateCandidatureResponse {
  message: string;
  candidature: Candidature;
}

interface ListCandidatureResponse {
  candidatures: Candidature[];
}

@Injectable({
  providedIn: 'root'
})
export class CandidatureService {
  constructor(private api: ServiceApi) {}

  submitApplication(jobId: number, cv: File, coverLetter: File): Observable<CreateCandidatureResponse> {
    const formData = new FormData();
    formData.append('jobId', String(jobId));
    formData.append('cv', cv);
    formData.append('coverLetter', coverLetter);
    return this.api.post<CreateCandidatureResponse>('candidatures', formData);
  }

  getRecruiterCandidatures(): Observable<Candidature[]> {
    return this.api.get<ListCandidatureResponse>('candidatures/recruiter').pipe(
      map((res) => res.candidatures ?? [])
    );
  }

  getCandidateCandidatures(): Observable<Candidature[]> {
    return this.api.get<ListCandidatureResponse>('candidatures/me').pipe(
      map((res) => res.candidatures ?? [])
    );
  }

  updateCandidatureStatus(id: number, status: CandidatureStatus): Observable<Candidature> {
    return this.api
      .patch<{ message: string; candidature: Candidature }>(`candidatures/${id}/status`, { status })
      .pipe(map((res) => res.candidature));
  }

  resolveFileUrl(path: string | null): string | null {
    return this.api.resolveStaticUrl(path);
  }
}

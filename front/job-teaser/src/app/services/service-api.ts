import { Injectable } from '@angular/core';
import { HttpClient, HttpHeaders } from '@angular/common/http';
import { Observable } from 'rxjs';

@Injectable({
  providedIn: 'root'
})
export class ServiceApi {
  private readonly baseUrl = 'http://localhost:3000/api';

  constructor(private http: HttpClient) {}

  private buildHeaders(options?: { isFormData?: boolean }): HttpHeaders {
    const token = localStorage.getItem('token');
    let headers = new HttpHeaders();

    if (!options?.isFormData) {
      headers = headers.set('Content-Type', 'application/json');
    }

    if (token) {
      headers = headers.set('Authorization', `Bearer ${token}`);
    }

    return headers;
  }

  get<T>(endpoint: string, options?: object): Observable<T> {
    return this.http.get<T>(`${this.baseUrl}/${endpoint}`, {
      ...options,
      headers: this.buildHeaders()
    });
  }

  post<T>(endpoint: string, body: unknown, options?: object): Observable<T> {
    const isFormData = typeof FormData !== 'undefined' && body instanceof FormData;
    return this.http.post<T>(`${this.baseUrl}/${endpoint}`, body, {
      ...options,
      headers: this.buildHeaders({ isFormData })
    });
  }

  put<T>(endpoint: string, body: unknown, options?: object): Observable<T> {
    const isFormData = typeof FormData !== 'undefined' && body instanceof FormData;
    return this.http.put<T>(`${this.baseUrl}/${endpoint}`, body, {
      ...options,
      headers: this.buildHeaders({ isFormData })
    });
  }

  patch<T>(endpoint: string, body: unknown, options?: object): Observable<T> {
    const isFormData = typeof FormData !== 'undefined' && body instanceof FormData;
    return this.http.patch<T>(`${this.baseUrl}/${endpoint}`, body, {
      ...options,
      headers: this.buildHeaders({ isFormData })
    });
  }

  delete<T>(endpoint: string, options?: object): Observable<T> {
    return this.http.delete<T>(`${this.baseUrl}/${endpoint}`, {
      ...options,
      headers: this.buildHeaders()
    });
  }

  resolveStaticUrl(path: string | null): string | null {
    if (!path) {
      return null;
    }
    if (/^https?:\/\//i.test(path)) {
      return path;
    }
    const root = this.baseUrl.replace(/\/api\/?$/, '');
    const normalized = path.startsWith('/') ? path : `/${path}`;
    return `${root}${normalized}`;
  }
}

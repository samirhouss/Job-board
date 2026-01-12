import { Injectable } from '@angular/core';
import { Observable, map } from 'rxjs';
import { ServiceApi } from './service-api';
import { User } from '../models/user.models';

@Injectable({
  providedIn: 'root'
})
export class ProfileService {
  private readonly basePath = 'users';

  constructor(private api: ServiceApi) { }

  getUser(): Observable<User> {
    return this.api.get<User>(`${this.basePath}/me`);
  }

  updateUser(userId: number, userData: Partial<User>): Observable<User> {
    return this.api
      .put<{ message: string; user: User }>(`${this.basePath}/${userId}`, userData)
      .pipe(map((response) => response.user));
  }

  uploadProfilePicture(userId: number, file: File): Observable<User> {
    const formData = new FormData();
    formData.append('profilePicture', file);
    return this.api
      .post<{ message: string; user: User }>(`${this.basePath}/${userId}/profile-picture`, formData)
      .pipe(map((response) => response.user));
  }

  deleteProfilePicture(userId: number): Observable<User> {
    return this.api
      .delete<{ message: string; user: User }>(`${this.basePath}/${userId}/profile-picture`)
      .pipe(map((response) => response.user));
  }

  resolveProfilePicture(path: string | null): string | null {
    return this.api.resolveStaticUrl(path);
  }
}

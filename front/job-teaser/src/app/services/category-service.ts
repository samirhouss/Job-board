import { Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { ServiceApi } from './service-api';
import { Category } from '../models/category.models';


@Injectable({
  providedIn: 'root'
})
export class CategoryService {
    constructor(private api: ServiceApi) {}

    getCategories(): Observable<Category[]>{
      return this.api.get<Category[]>('category/get-category');
    }
  
}

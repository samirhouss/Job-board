import { Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { ServiceApi } from './service-api';
import { Company } from '../models/company-models';


@Injectable({
  providedIn: 'root'
})
export class CompanyService {
    constructor(private api: ServiceApi) {}

    getCompanies(): Observable<Company[]>{
      return this.api.get<Company[]>('company/get-all-company');
    }
  
}

import { Routes } from '@angular/router';
import { RegisterPage } from './page/auth/register-page/register-page';
import { LoginPage } from './page/auth/login-page/login-page';
import { RoleChoice } from './page/auth/role-choice/role-choice';
import { authGuard } from './guards/admin-guard';
import { candidateGuard } from './guards/candidate-guard';
import { candidateOrRecruiterGuard } from './guards/candidate-or-recruiter-guard';
import { recruiterGuard } from './guards/recruiter-guard';
import { AdminLayout } from './layout/admin-layout/admin-layout';
import { AdminUsersPage } from './page/admin-pannel/users/admin-users-page';
import { AdminJobsPage } from './page/admin-pannel/jobs/admin-jobs-page';
import { AdminCompaniesPage } from './page/admin-pannel/companies/admin-companies-page';
import { AdminCategoriesPage } from './page/admin-pannel/categories/admin-categories-page';
import { AdminCandidaturesPage } from './page/admin-pannel/candidatures/admin-candidatures-page';
import { CreateJobPage } from './page/recruiter/create-job/create-job-page';
import { RecruiterCandidaturesPage } from './page/recruiter/candidatures/recruiter-candidatures-page';
import { JobPage } from './page/jobs/job-page/job-page';
import { JobDetailPage } from './page/jobs/job-detail/job-detail';
import { CandidateCandidaturesPage } from './page/candidate/candidatures/candidate-candidatures-page';
import { MessagesPage } from './page/messages/messages-page';
import { HomePage } from './page/home/home-page';
import { CompanyPage } from './page/companies/companies-page';
import { CategoryPage } from './page/Categories/categories-page';
import { HeaderProfilePageCard } from './components/header-profile-page-card/header-profile-page-card';
import { ProfilePage } from './page/profile-page/profile-page';

export const routes: Routes = [
  { path: '', redirectTo: 'accueil', pathMatch: 'full' },
  { path: 'accueil', component: HomePage },
  { path: 'register', component: RegisterPage },
  { path: 'login', component: LoginPage },
  { path: 'role-choice', component: RoleChoice },
  { path: 'jobs', component: JobPage },
  { path: 'jobs/:id', component: JobDetailPage },
  { path: 'categories', component:  CategoryPage},
  { path: 'companies', component:  CompanyPage},
    { path: 'profile', component: ProfilePage },

  {
    path: 'recruiter/jobs/new',
    canActivate: [recruiterGuard],
    component: CreateJobPage
  },
  {
    path: 'recruiter/candidatures',
    canActivate: [recruiterGuard],
    component: RecruiterCandidaturesPage
  },
  {
    path: 'candidate/candidatures',
    canActivate: [candidateGuard],
    component: CandidateCandidaturesPage
  },
  {
    path: 'messages',
    canActivate: [candidateOrRecruiterGuard],
    component: MessagesPage
  },


  {
    path: 'admin',
    canActivate: [authGuard],
    canActivateChild: [authGuard],
    component: AdminLayout,
    children: [
      { path: '', redirectTo: 'users', pathMatch: 'full' },
      { path: 'users', component: AdminUsersPage },
      { path: 'jobs', component: AdminJobsPage },
      { path: 'companies', component: AdminCompaniesPage },
      { path: 'categories', component: AdminCategoriesPage },
      { path: 'candidatures', component: AdminCandidaturesPage }
    ]
  },
  { path: '**', redirectTo: 'accueil' }
];

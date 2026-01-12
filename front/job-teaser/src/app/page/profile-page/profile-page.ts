import { Component, OnDestroy, OnInit, signal } from '@angular/core';
import { CommonModule, NgFor, NgIf } from '@angular/common';
import { ProfileService } from '../../services/profile-service';
import { HeaderProfilePageCard } from '../../components/header-profile-page-card/header-profile-page-card';
import { User } from '../../models/user.models';
import { Candidature, CandidatureService } from '../../services/candidature-service';
import { Observable, Subscription, of } from 'rxjs';
import { map, switchMap } from 'rxjs/operators';
import { RouterLink } from '@angular/router';

interface ProfileSummaryCard {
  title: string;
  value: string;
  detail: string;
  accent?: 'primary' | 'success' | 'warning';
}

interface ProfileQuickLink {
  label: string;
  description: string;
  route: string;
}

interface ProfileActivityItem {
  title: string;
  subtitle: string;
  tag: string;
  accent: 'primary' | 'success' | 'warning';
}

@Component({
  selector: 'app-profile-page',
  imports: [CommonModule, NgIf, NgFor, HeaderProfilePageCard, RouterLink],
  templateUrl: './profile-page.html',
  styleUrl: './profile-page.css',
  standalone: true
})
export class ProfilePage implements OnInit, OnDestroy {
  readonly userInfo = signal<User | null>(null);
  readonly summaryCards = signal<ProfileSummaryCard[]>([]);
  readonly quickLinks = signal<ProfileQuickLink[]>([]);
  readonly recentActivity = signal<ProfileActivityItem[]>([]);
  readonly summaryLoading = signal(false);
  readonly summaryError = signal<string | null>(null);
  readonly feedbackMessage = signal<{ type: 'success' | 'error'; text: string } | null>(null);

  private summarySub?: Subscription;

  constructor(
    private userService: ProfileService,
    private candidatureService: CandidatureService
  ) {}

  ngOnInit(): void {
    this.fetchUser();
  }

  ngOnDestroy(): void {
    this.summarySub?.unsubscribe();
  }

  fetchUser(): void {
    this.userService.getUser().subscribe({
      next: (user: User) => {
        const normalized = this.normalizeUser(user);
        this.userInfo.set(normalized);
        this.prepareQuickLinks(normalized.role);
        this.loadSummaryForRole(normalized.role);
      },
      error: (err) => {
        console.error("Error while retrieving the user", err);
      }
    });
  }

  onUserUpdate(updatedData: { firstname: string; lastname: string; profilePictureFile?: File | null }): void {
    const current = this.userInfo();
    if (current) {
      const userId = current.id;
      const hasNamesChanged =
        updatedData.firstname.trim() !== current.firstname ||
        updatedData.lastname.trim() !== current.lastname;
      const hasPicture = !!updatedData.profilePictureFile;

      if (!hasNamesChanged && !hasPicture) {
        this.feedbackMessage.set({ type: 'error', text: 'Aucun changement détecté.' });
        return;
      }

      let sequence: Observable<User> = of(current);

      if (hasNamesChanged) {
        sequence = sequence.pipe(
          switchMap(() =>
            this.userService
              .updateUser(userId, {
                firstname: updatedData.firstname.trim(),
                lastname: updatedData.lastname.trim()
              })
              .pipe(map((user) => this.normalizeUser(user)))
          )
        );
      }

      if (updatedData.profilePictureFile) {
        const file = updatedData.profilePictureFile;
        sequence = sequence.pipe(
          switchMap(() =>
            this.userService
              .uploadProfilePicture(userId, file)
              .pipe(map((user) => this.normalizeUser(user)))
          )
        );
      }

      sequence.subscribe({
        next: (updatedUser) => {
          const normalized = this.normalizeUser(updatedUser);
          this.userInfo.set(normalized);
          this.prepareQuickLinks(normalized.role);
          this.loadSummaryForRole(normalized.role);
          this.feedbackMessage.set({ type: 'success', text: 'Profil mis à jour avec succès.' });
          setTimeout(() => this.feedbackMessage.set(null), 4000);
        },
        error: (error) => {
          console.error('Error while updating:', error);
          this.feedbackMessage.set({ type: 'error', text: 'Une erreur est survenue lors de la mise à jour.' });
          setTimeout(() => this.feedbackMessage.set(null), 5000);
        }
      });
    }
  }

  private prepareQuickLinks(role: string | null): void {
    if (role === 'RECRUTEUR') {
      this.quickLinks.set([
        {
          label: 'Publier une offre',
          description: 'Ajoutez une nouvelle opportunité pour votre entreprise.',
          route: '/recruiter/jobs/new'
        },
        {
          label: 'Gérer les candidatures',
          description: 'Suivez les profils intéressés par vos annonces.',
          route: '/recruiter/candidatures'
        },
        {
          label: 'Messagerie',
          description: 'Poursuivez la discussion avec les talents sélectionnés.',
          route: '/messages'
        }
      ]);
    } else if (role === 'CANDIDAT') {
      this.quickLinks.set([
        {
          label: 'Découvrir des offres',
          description: 'Explorez les nouvelles opportunités disponibles.',
          route: '/jobs'
        },
        {
          label: 'Suivre mes candidatures',
          description: 'Consultez l’état de vos candidatures en un coup d’œil.',
          route: '/candidate/candidatures'
        },
        {
          label: 'Messagerie',
          description: 'Restez en contact avec les recruteurs.',
          route: '/messages'
        }
      ]);
    } else {
      this.quickLinks.set([
        {
          label: 'Tableau de bord',
          description: 'Accéder à l’espace d’administration.',
          route: '/admin'
        }
      ]);
    }
  }

  private loadSummaryForRole(role: string | null): void {
    this.summarySub?.unsubscribe();
    this.summaryLoading.set(true);
    this.summaryError.set(null);

    if (role === 'RECRUTEUR') {
      this.summarySub = this.candidatureService.getRecruiterCandidatures().subscribe({
        next: (candidatures) => {
          this.populateFromCandidatures(candidatures, 'RECRUTEUR');
          this.summaryLoading.set(false);
        },
        error: () => {
          this.summaryError.set('Impossible de charger vos statistiques.');
          this.summaryLoading.set(false);
        }
      });
    } else if (role === 'CANDIDAT') {
      this.summarySub = this.candidatureService.getCandidateCandidatures().subscribe({
        next: (candidatures) => {
          this.populateFromCandidatures(candidatures, 'CANDIDAT');
          this.summaryLoading.set(false);
        },
        error: () => {
          this.summaryError.set('Impossible de charger vos statistiques.');
          this.summaryLoading.set(false);
        }
      });
    } else {
      this.summaryCards.set([
        {
          title: 'Profil actif',
          value: 'Oui',
          detail: 'Accès complet à la plateforme.'
        }
      ]);
      this.recentActivity.set([]);
      this.summaryLoading.set(false);
    }
  }

  private populateFromCandidatures(candidatures: Candidature[], role: 'CANDIDAT' | 'RECRUTEUR'): void {
    const total = candidatures.length;
    const interested = candidatures.filter((c) => c.status === 'INTERESSE').length;
    const declined = candidatures.filter((c) => c.status === 'NON_INTERESSE').length;
    const pending = candidatures.filter((c) => c.status === 'EN_ATTENTE').length;

    if (role === 'CANDIDAT') {
      this.summaryCards.set([
        {
          title: 'Candidatures envoyées',
          value: String(total),
          detail: 'Total des opportunités auxquelles vous avez postulé.',
          accent: 'primary'
        },
        {
          title: 'Entretiens obtenus',
          value: String(interested),
          detail: 'Candidatures retenues par les recruteurs.',
          accent: 'success'
        },
        {
          title: 'En attente',
          value: String(pending),
          detail: 'Candidatures toujours en cours de traitement.',
          accent: 'warning'
        }
      ]);
    } else {
      this.summaryCards.set([
        {
          title: 'Candidatures reçues',
          value: String(total),
          detail: 'Nombre de profils intéressés par vos offres.',
          accent: 'primary'
        },
        {
          title: 'Profils à relancer',
          value: String(pending),
          detail: 'Candidatures en attente de votre réponse.',
          accent: 'warning'
        },
        {
          title: 'Talents retenus',
          value: String(interested),
          detail: 'Profils présélectionnés pour avancer.',
          accent: 'success'
        }
      ]);
    }

    const sorted = candidatures
      .slice()
      .sort((a, b) => {
        const aTime = a.created_at ? new Date(a.created_at).getTime() : 0;
        const bTime = b.created_at ? new Date(b.created_at).getTime() : 0;
        return bTime - aTime;
      })
      .slice(0, 4);

    this.recentActivity.set(
      sorted.map((candidature) => ({
        title: candidature.job?.title ?? 'Offre sans titre',
        subtitle: `${this.getStatusLabel(candidature.status)} • ${this.formatDate(candidature.created_at)}`,
        tag: candidature.job?.company?.name ?? 'Entreprise inconnue',
        accent: this.mapStatusToAccent(candidature.status)
      }))
    );
  }

  private normalizeUser(user: User): User {
    const resolved = this.userService.resolveProfilePicture(user.profile_picture ?? null);
    return { ...user, profile_picture: resolved ?? null };
  }

  private getStatusLabel(status: Candidature['status']): string {
    switch (status) {
      case 'INTERESSE':
        return 'Retenue';
      case 'NON_INTERESSE':
        return 'Refusée';
      default:
        return 'En attente';
    }
  }

  private mapStatusToAccent(status: Candidature['status']): 'primary' | 'success' | 'warning' {
    switch (status) {
      case 'INTERESSE':
        return 'success';
      case 'NON_INTERESSE':
        return 'primary';
      default:
        return 'warning';
    }
  }

  private formatDate(value?: string | null): string {
    if (!value) {
      return 'Date inconnue';
    }
    const parsed = new Date(value);
    if (Number.isNaN(parsed.getTime())) {
      return 'Date inconnue';
    }
    return new Intl.DateTimeFormat('fr-FR', {
      year: 'numeric',
      month: 'short',
      day: 'numeric'
    }).format(parsed);
  }
}

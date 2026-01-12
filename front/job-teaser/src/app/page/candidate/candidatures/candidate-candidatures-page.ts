import { CommonModule } from '@angular/common';
import { Component, OnInit, computed, signal } from '@angular/core';
import { Router } from '@angular/router';
import { Candidature, CandidatureService, CandidatureStatus } from '../../../services/candidature-service';
import { ButtonComponent } from '../../../shared/components/button/button.component';
import { AuthService } from '../../../services/auth-service';

type BoardColumn = 'applied' | 'followUp' | 'interview' | 'decision';

interface BoardColumnConfig {
  key: BoardColumn;
  label: string;
  hint: string;
}

@Component({
  selector: 'app-candidate-candidatures-page',
  standalone: true,
  imports: [CommonModule, ButtonComponent],
  templateUrl: './candidate-candidatures-page.html',
  styleUrl: './candidate-candidatures-page.css'
})
export class CandidateCandidaturesPage implements OnInit {
  readonly candidatures = signal<Candidature[]>([]);
  readonly loading = signal(true);
  readonly error = signal<string | null>(null);
  readonly showBoard = signal(false);
  readonly boardState = signal<Record<number, BoardColumn>>({});
  readonly draggingId = signal<number | null>(null);
  readonly dragOverColumn = signal<BoardColumn | null>(null);

  readonly boardColumns: BoardColumnConfig[] = [
    {
      key: 'applied',
      label: 'Candidature envoyée',
      hint: 'Vos candidatures fraîchement envoyées aux recruteurs.'
    },
    {
      key: 'followUp',
      label: 'Relance réalisée',
      hint: 'Dossiers pour lesquels une relance ou un suivi a été effectué.'
    },
    {
      key: 'interview',
      label: 'Entretien obtenu',
      hint: 'Rencontres planifiées ou étapes de sélection en cours.'
    },
    {
      key: 'decision',
      label: 'Décision finale',
      hint: 'Candidatures avec un retour ou une décision finale.'
    }
  ];

  readonly boardView = computed(() => {
    const state = this.boardState();
    const items = this.candidatures();
    const buckets: Record<BoardColumn, Candidature[]> = {
      applied: [],
      followUp: [],
      interview: [],
      decision: []
    };

    items.forEach((candidature) => {
      const column = state[candidature.id] ?? this.resolveDefaultColumn(candidature);
      buckets[column].push(candidature);
    });

    (Object.keys(buckets) as BoardColumn[]).forEach((key) => {
      buckets[key].sort((a, b) => {
        const aTime = a.created_at ? new Date(a.created_at).getTime() : 0;
        const bTime = b.created_at ? new Date(b.created_at).getTime() : 0;
        return bTime - aTime;
      });
    });

    return this.boardColumns.map((column) => ({
      ...column,
      items: buckets[column.key]
    }));
  });

  private readonly boardStorageKey: string;

  constructor(
    private candidatureService: CandidatureService,
    private router: Router,
    private authService: AuthService
  ) {
    this.boardStorageKey = this.buildBoardStorageKey();
    this.showBoard.set(this.loadBoardPreference());
  }

  ngOnInit(): void {
    this.fetchCandidatures();
  }

  fetchCandidatures(): void {
    this.loading.set(true);
    this.error.set(null);
    this.candidatureService.getCandidateCandidatures().subscribe({
      next: (candidatures) => {
        this.candidatures.set(candidatures);
        this.syncBoardState(candidatures);
        this.loading.set(false);
      },
      error: (err) => {
        const message = err?.error?.error ?? 'Impossible de récupérer vos candidatures.';
        this.error.set(message);
        this.loading.set(false);
      }
    });
  }

  toggleBoard(): void {
    this.showBoard.update((value) => {
      const next = !value;
      this.persistBoardPreference(next);
      return next;
    });
  }

  onDragStart(event: DragEvent, candidatureId: number): void {
    if (event.dataTransfer) {
      event.dataTransfer.setData('text/plain', String(candidatureId));
      event.dataTransfer.effectAllowed = 'move';
    }
    this.draggingId.set(candidatureId);
  }

  onDragOver(event: DragEvent): void {
    event.preventDefault();
    if (event.dataTransfer) {
      event.dataTransfer.dropEffect = 'move';
    }
  }

  onDragEnter(event: DragEvent, column: BoardColumn): void {
    event.preventDefault();
    this.dragOverColumn.set(column);
  }

  onDragLeave(event: DragEvent, column: BoardColumn): void {
    const currentTarget = event.currentTarget as HTMLElement | null;
    const relatedTarget = event.relatedTarget as HTMLElement | null;
    if (!currentTarget || (relatedTarget && currentTarget.contains(relatedTarget))) {
      return;
    }
    if (this.dragOverColumn() === column) {
      this.dragOverColumn.set(null);
    }
  }

  onDrop(event: DragEvent, column: BoardColumn): void {
    event.preventDefault();
    const data = event.dataTransfer?.getData('text/plain');
    const draggedId = data ? Number(data) : this.draggingId();
    if (Number.isNaN(draggedId) || !draggedId) {
      this.draggingId.set(null);
      this.dragOverColumn.set(null);
      return;
    }
    this.moveCandidatureToColumn(draggedId, column);
    this.draggingId.set(null);
    this.dragOverColumn.set(null);
  }

  onDragEnd(): void {
    this.draggingId.set(null);
    this.dragOverColumn.set(null);
  }

  trackByCandidatureId(_index: number, candidature: Candidature): number {
    return candidature.id;
  }

  openDocument(url: string | null): void {
    if (!url) {
      return;
    }
    window.open(url, '_blank', 'noopener');
  }

  openMessages(candidatureId: number): void {
    this.router.navigate(['/messages'], {
      queryParams: { candidatureId }
    });
  }

  getStatusLabel(status: CandidatureStatus): string {
    switch (status) {
      case 'INTERESSE':
        return 'Candidature retenue';
      case 'NON_INTERESSE':
        return 'Candidature non retenue';
      default:
        return 'En attente';
    }
  }

  getStatusClass(status: CandidatureStatus): string {
    switch (status) {
      case 'INTERESSE':
        return 'status status--success';
      case 'NON_INTERESSE':
        return 'status status--danger';
      default:
        return 'status status--pending';
    }
  }

  formatDate(value?: string | null): string {
    if (!value) {
      return 'Date non disponible';
    }
    const parsed = new Date(value);
    if (Number.isNaN(parsed.getTime())) {
      return 'Date non disponible';
    }
    return new Intl.DateTimeFormat('fr-FR', {
      year: 'numeric',
      month: 'long',
      day: 'numeric'
    }).format(parsed);
  }

  private moveCandidatureToColumn(candidatureId: number, column: BoardColumn): void {
    this.boardState.update((state) => {
      const exists = this.candidatures().some((c) => c.id === candidatureId);
      if (!exists) {
        return state;
      }
      if (state[candidatureId] === column) {
        return state;
      }
      const next = { ...state, [candidatureId]: column };
      this.persistBoardState(next);
      return next;
    });
  }

  private syncBoardState(candidatures: Candidature[]): void {
    const saved = this.loadBoardState();
    const next: Record<number, BoardColumn> = {};
    candidatures.forEach((candidature) => {
      const savedColumn = saved?.[candidature.id];
      if (this.isBoardColumn(savedColumn)) {
        next[candidature.id] = savedColumn;
      } else {
        next[candidature.id] = this.resolveDefaultColumn(candidature);
      }
    });
    this.boardState.set(next);
    this.persistBoardState(next);
  }

  private loadBoardState(): Record<number, BoardColumn> {
    if (typeof window === 'undefined') {
      return {};
    }
    try {
      const raw = localStorage.getItem(this.boardStorageKey);
      if (!raw) {
        return {};
      }
      const parsed = JSON.parse(raw) as Record<string, BoardColumn>;
      const result: Record<number, BoardColumn> = {};
      Object.entries(parsed).forEach(([key, value]) => {
        const id = Number(key);
        if (!Number.isNaN(id) && this.isBoardColumn(value)) {
          result[id] = value;
        }
      });
      return result;
    } catch {
      return {};
    }
  }

  private persistBoardState(state: Record<number, BoardColumn>): void {
    if (typeof window === 'undefined') {
      return;
    }
    try {
      const payload: Record<string, BoardColumn> = {};
      Object.entries(state).forEach(([key, value]) => {
        if (this.isBoardColumn(value)) {
          payload[key] = value;
        }
      });
      localStorage.setItem(this.boardStorageKey, JSON.stringify(payload));
    } catch {
      // Ignore persistence errors (e.g., storage disabled)
    }
  }

  private resolveDefaultColumn(candidature: Candidature): BoardColumn {
    switch (candidature.status) {
      case 'INTERESSE':
        return 'interview';
      case 'NON_INTERESSE':
        return 'decision';
      default:
        return 'applied';
    }
  }

  private isBoardColumn(value: unknown): value is BoardColumn {
    return value === 'applied' || value === 'followUp' || value === 'interview' || value === 'decision';
  }

  private buildBoardStorageKey(): string {
    const userId = this.authService.getUserId();
    return userId ? `jobboard:candidate:${userId}` : 'jobboard:candidate';
  }

  private loadBoardPreference(): boolean {
    if (typeof window === 'undefined') {
      return false;
    }
    try {
      const raw = localStorage.getItem(`${this.boardStorageKey}:view`);
      return raw === 'board';
    } catch {
      return false;
    }
  }

  private persistBoardPreference(isBoard: boolean): void {
    if (typeof window === 'undefined') {
      return;
    }
    try {
      localStorage.setItem(`${this.boardStorageKey}:view`, isBoard ? 'board' : 'list');
    } catch {
      // ignore storage issues
    }
  }
}

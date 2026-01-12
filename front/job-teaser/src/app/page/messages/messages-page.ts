import { CommonModule } from '@angular/common';
import { AfterViewInit, Component, ElementRef, OnDestroy, OnInit, ViewChild, computed, signal } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { Candidature, CandidatureService } from '../../services/candidature-service';
import { MessageService, MessagePayload } from '../../services/message-service';
import { AuthService } from '../../services/auth-service';
import { ButtonComponent } from '../../shared/components/button/button.component';
import { FormControl, ReactiveFormsModule, Validators } from '@angular/forms';
import { Subscription } from 'rxjs';

@Component({
  selector: 'app-messages-page',
  standalone: true,
  imports: [CommonModule, ButtonComponent, ReactiveFormsModule],
  templateUrl: './messages-page.html',
  styleUrl: './messages-page.css'
})
export class MessagesPage implements OnInit, OnDestroy, AfterViewInit {
  readonly conversations = signal<Candidature[]>([]);
  readonly loadingConversations = signal(true);
  readonly conversationError = signal<string | null>(null);

  readonly selectedCandidatureId = signal<number | null>(null);
  readonly messages = signal<MessagePayload[]>([]);
  readonly loadingMessages = signal(false);
  readonly messagesError = signal<string | null>(null);
  readonly sending = signal(false);
  readonly sendError = signal<string | null>(null);
  readonly messageControl = new FormControl('', { nonNullable: true, validators: [Validators.required] });

  readonly userId: number | null;
  readonly isCandidate: boolean;
  readonly unreadMap = signal(new Map<number, boolean>());

  readonly hasConversations = computed(() => this.conversations().length > 0);
  private subscriptions: Subscription[] = [];
  private currentJoinedConversation: number | null = null;
  @ViewChild('thread') private threadRef?: ElementRef<HTMLDivElement>;

  constructor(
    private candidatureService: CandidatureService,
    private messageService: MessageService,
    private authService: AuthService,
    private route: ActivatedRoute,
    private router: Router
  ) {
    this.userId = this.authService.getUserId();
    this.isCandidate = this.authService.getUserRole() === 'CANDIDAT';
  }

  ngOnInit(): void {
    const socketSub = this.messageService.onMessage().subscribe((incoming) => {
      const incomingId = Number(incoming.candidature_id);
      if (this.selectedCandidatureId() === incomingId) {
        this.appendMessage(incoming, true);
      } else {
        this.markConversationUnread(incomingId);
        this.loadConversations();
      }
    });
    this.subscriptions.push(socketSub);

    this.loadConversations();
    const querySub = this.route.queryParamMap.subscribe((params) => {
      const initialId = Number(params.get('candidatureId'));
      if (initialId && this.conversations().some((c) => c.id === initialId)) {
        this.selectConversation(initialId);
      }
    });
    this.subscriptions.push(querySub);
  }

  ngAfterViewInit(): void {
    this.scrollThreadToBottom();
  }

  ngOnDestroy(): void {
    if (this.currentJoinedConversation) {
      this.messageService.leaveConversation(this.currentJoinedConversation);
    }
    this.messageService.disconnect();
    this.subscriptions.forEach((sub) => sub.unsubscribe());
  }

  loadConversations(): void {
    this.loadingConversations.set(true);
    this.conversationError.set(null);

    const source$ =
      this.authService.getUserRole() === 'RECRUTEUR'
        ? this.candidatureService.getRecruiterCandidatures()
        : this.candidatureService.getCandidateCandidatures();

    const sub = source$.subscribe({
      next: (candidatures) => {
        const relevant = candidatures.filter((c) => c.status === 'INTERESSE');
        const previousIds = new Set(this.conversations().map((c) => c.id));
        const nextIds = new Set(relevant.map((c) => c.id));
        nextIds.forEach((id) => this.messageService.joinConversation(id));
        previousIds.forEach((id) => {
          if (!nextIds.has(id)) {
            this.messageService.leaveConversation(id);
          }
        });
        this.conversations.set(relevant);
        this.loadingConversations.set(false);
        this.unreadMap.update((map) => {
          const next = new Map<number, boolean>();
          relevant.forEach((conv) => {
            if (map.get(conv.id)) {
              next.set(conv.id, true);
            }
          });
          return next;
        });

        const queryId = Number(this.route.snapshot.queryParamMap.get('candidatureId'));
        if (queryId && relevant.some((c) => c.id === queryId)) {
          this.selectConversation(queryId);
        } else if (relevant.length && this.selectedCandidatureId() === null) {
          this.selectConversation(relevant[0].id);
        }
      },
      error: (err) => {
        const message = err?.error?.error ?? 'Impossible de charger vos conversations.';
        this.conversationError.set(message);
        this.loadingConversations.set(false);
      }
    });

    this.subscriptions.push(sub);
  }

  selectConversation(candidatureId: number): void {
    if (this.selectedCandidatureId() === candidatureId) {
      return;
    }
    this.currentJoinedConversation = candidatureId;
    this.messageService.joinConversation(candidatureId);
    this.selectedCandidatureId.set(candidatureId);
    this.messages.set([]);
    this.clearUnread(candidatureId);

    this.router.navigate([], {
      queryParams: { candidatureId },
      queryParamsHandling: 'merge'
    });

    this.loadMessages(candidatureId);
    queueMicrotask(() => this.scrollThreadToBottom());
  }

  loadMessages(candidatureId: number): void {
    this.loadingMessages.set(true);
    this.messagesError.set(null);
    const sub = this.messageService.getMessages(candidatureId).subscribe({
      next: (res) => {
        this.messages.set(res.messages ?? []);
        this.loadingMessages.set(false);
        this.clearUnread(candidatureId);
        queueMicrotask(() => this.scrollThreadToBottom());
      },
      error: (err) => {
        const message = err?.error?.error ?? 'Impossible de charger les messages.';
        this.messagesError.set(message);
        this.loadingMessages.set(false);
      }
    });
    this.subscriptions.push(sub);
  }

  sendMessage(event?: Event): void {
    event?.preventDefault();
    const candidatureId = this.selectedCandidatureId();
    if (!candidatureId || this.messageControl.invalid) {
      this.messageControl.markAsTouched();
      return;
    }
    const content = this.messageControl.value.trim();
    if (!content) {
      this.messageControl.setValue('');
      return;
    }

    this.sendError.set(null);
    this.sending.set(true);

    const sub = this.messageService.sendMessage(candidatureId, content).subscribe({
      next: (message) => {
        this.appendMessage(message, true);
        this.messageControl.setValue('');
        this.sending.set(false);
        this.clearUnread(candidatureId);
      },
      error: (err) => {
        const message = err?.error ?? err?.message ?? 'Impossible d\'envoyer le message.';
        this.sendError.set(message);
        this.sending.set(false);
      }
    });

    this.subscriptions.push(sub);
  }

  getSenderName(message: MessagePayload): string {
    if (message.sender) {
      return `${message.sender.firstname} ${message.sender.lastname}`.trim();
    }
    return 'Utilisateur';
  }

  getConversationTitle(conversation: Candidature): string {
    if (this.isCandidate) {
      return conversation.job?.title ?? 'Offre indisponible';
    }
    return this.resolveCandidateName(conversation);
  }

  getConversationSubtitle(conversation: Candidature): string {
    if (this.isCandidate) {
      return conversation.job?.company?.name ?? 'Entreprise inconnue';
    }
    const jobTitle = conversation.job?.title ?? null;
    const companyName = conversation.job?.company?.name ?? null;
    if (jobTitle && companyName) {
      return `${jobTitle} · ${companyName}`;
    }
    return jobTitle ?? companyName ?? 'Offre indisponible';
  }

  isOwnMessage(message: MessagePayload): boolean {
    return !!this.userId && message.sender_id === this.userId;
  }

  private appendMessage(message: MessagePayload, shouldScroll = false): void {
    this.messages.update((list) => {
      if (list.some((existing) => existing.id === message.id)) {
        return list;
      }
      return [...list, message];
    });
    if (shouldScroll) {
      queueMicrotask(() => this.scrollThreadToBottom());
    }
  }

  private scrollThreadToBottom(): void {
    const attempt = (retries: number) => {
      const el = this.threadRef?.nativeElement;
      if (!el) {
        if (retries > 0) {
          setTimeout(() => attempt(retries - 1), 16);
        }
        return;
      }
      requestAnimationFrame(() => {
        el.scrollTop = el.scrollHeight;
      });
    };
    attempt(3);
  }

  private markConversationUnread(candidatureId: number): void {
    this.unreadMap.update((map) => {
      if (map.get(candidatureId)) {
        return map;
      }
      const next = new Map(map);
      next.set(candidatureId, true);
      return next;
    });
  }

  private clearUnread(candidatureId: number): void {
    this.unreadMap.update((map) => {
      if (!map.has(candidatureId)) {
        return map;
      }
      const next = new Map(map);
      next.delete(candidatureId);
      return next;
    });
  }

  private resolveCandidateName(conversation: Candidature): string {
    const user = conversation.user;
    if (!user) {
      return 'Candidat indisponible';
    }
    const parts = [user.firstname, user.lastname].filter(Boolean);
    if (parts.length) {
      return parts.join(' ');
    }
    return user.email || 'Candidat';
  }
}

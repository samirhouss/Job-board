import { Injectable } from '@angular/core';
import { map, Observable, Subject } from 'rxjs';
import { io, Socket } from 'socket.io-client';
import { ServiceApi } from './service-api';

export interface ConversationInfo {
  id: number;
  title: string;
  subtitle: string;
  status: string;
}

export interface MessagePayload {
  id: number;
  candidature_id: number;
  sender_id: number;
  content: string;
  sent_at: string;
  sender?: {
    id: number;
    firstname: string;
    lastname: string;
    email: string;
  } | null;
}

interface MessageListResponse {
  candidature: {
    id: number;
    status: string;
    job: {
      id: number;
      title: string;
      company: { id: number; name: string } | null;
    } | null;
    user: {
      id: number;
      firstname: string;
      lastname: string;
      email: string;
    } | null;
  };
  messages: MessagePayload[];
}

interface CreateMessageResponse {
  message: string;
  data: MessagePayload;
}

@Injectable({
  providedIn: 'root'
})
export class MessageService {
  private readonly socketUrl = 'http://localhost:3000';
  private socket?: Socket;
  private readonly messageSubject = new Subject<MessagePayload>();
  private readonly joinedConversations = new Set<number>();

  constructor(private api: ServiceApi) {}

  private ensureSocket(): void {
    if (typeof window === 'undefined') {
      return;
    }
    if (this.socket) {
      return;
    }
    const token = localStorage.getItem('token');
    this.socket = io(this.socketUrl, {
      auth: {
        token
      },
      autoConnect: false
    });

    this.socket.on('connect_error', (err) => {
      console.error('Socket connection error:', err?.message ?? err);
    });

    this.socket.on('connect', () => {
      this.joinedConversations.forEach((id) => {
        this.socket?.emit('candidature:join', { candidatureId: id });
      });
    });

    this.socket.on('message:received', (payload: MessagePayload) => {
      this.messageSubject.next(payload);
    });
  }

  connect(): void {
    this.ensureSocket();
    if (this.socket && !this.socket.connected) {
      this.socket.connect();
    }
  }

  disconnect(): void {
    this.socket?.disconnect();
  }

  joinConversation(candidatureId: number): void {
    this.joinedConversations.add(candidatureId);
    this.connect();
    if (!this.socket) {
      return;
    }
    if (this.socket.connected) {
      this.socket.emit('candidature:join', { candidatureId });
    } else {
      this.socket.once('connect', () => {
        this.socket?.emit('candidature:join', { candidatureId });
      });
    }
  }

  leaveConversation(candidatureId: number): void {
    this.joinedConversations.delete(candidatureId);
    this.socket?.emit('candidature:leave', { candidatureId });
  }

  onMessage(): Observable<MessagePayload> {
    this.connect();
    return this.messageSubject.asObservable();
  }

  getMessages(candidatureId: number): Observable<MessageListResponse> {
    return this.api.get<MessageListResponse>(`messages/${candidatureId}`);
  }

  sendMessage(candidatureId: number, content: string): Observable<MessagePayload> {
    this.connect();
    return this.api
      .post<CreateMessageResponse>('messages', { candidatureId, content })
      .pipe(
        map((res) => {
          const message = res.data;
          this.messageSubject.next(message);
          return message;
        })
      );
  }
}

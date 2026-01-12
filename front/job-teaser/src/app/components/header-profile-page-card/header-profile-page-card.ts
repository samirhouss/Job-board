import { CommonModule, NgIf } from '@angular/common';
import {
  Component,
  ElementRef,
  EventEmitter,
  Input,
  OnChanges,
  OnDestroy,
  Output,
  SimpleChanges,
  ViewChild
} from '@angular/core';
import { User } from '../../models/user.models';

@Component({
  selector: 'app-header-profile-page-card',
  standalone: true,
  imports: [CommonModule, NgIf],
  templateUrl: './header-profile-page-card.html',
  styleUrl: './header-profile-page-card.css'
})
export class HeaderProfilePageCard implements OnChanges, OnDestroy {
  @Input() user!: User;
  @Output() userUpdated = new EventEmitter<{
    firstname: string;
    lastname: string;
    profilePictureFile?: File | null;
  }>();

  @ViewChild('firstnameInput') firstnameInput!: ElementRef<HTMLInputElement>;
  @ViewChild('lastnameInput') lastnameInput!: ElementRef<HTMLInputElement>;
  @ViewChild('fileInput') fileInput!: ElementRef<HTMLInputElement>;

  isDisabled = true;
  private selectedProfileFile: File | null = null;
  private selectedProfilePreview: string | null = null;

  ngOnChanges(changes: SimpleChanges): void {
    if (changes['user'] && this.user) {
      this.resetSelection();
      if (this.firstnameInput) {
        this.firstnameInput.nativeElement.value = this.user.firstname;
      }
      if (this.lastnameInput) {
        this.lastnameInput.nativeElement.value = this.user.lastname;
      }
    }
  }

  onEdit(): void {
    const firstname = this.firstnameInput?.nativeElement.value.trim();
    const lastname = this.lastnameInput?.nativeElement.value.trim();

    if (!firstname || !lastname) {
      alert('Merci de renseigner prénom et nom.');
      return;
    }

    const payload: {
      firstname: string;
      lastname: string;
      profilePictureFile?: File | null;
    } = { firstname, lastname };

    if (this.selectedProfileFile) {
      payload.profilePictureFile = this.selectedProfileFile;
    }

    this.userUpdated.emit(payload);
    this.resetSelection();
    this.isDisabled = true;
  }

  toggleInput(): void {
    this.isDisabled = !this.isDisabled;
    if (this.isDisabled) {
      this.resetSelection();
      if (this.firstnameInput) {
        this.firstnameInput.nativeElement.value = this.user.firstname;
      }
      if (this.lastnameInput) {
        this.lastnameInput.nativeElement.value = this.user.lastname;
      }
    } else {
      queueMicrotask(() => this.firstnameInput?.nativeElement.focus());
    }
  }

  getInitials(firstname: string, lastname: string): string {
    const firstInitial = firstname ? firstname.charAt(0).toUpperCase() : '';
    const lastInitial = lastname ? lastname.charAt(0).toUpperCase() : '';
    return `${firstInitial}${lastInitial}`;
  }

  triggerFileInput(): void {
    if (!this.isDisabled) {
      this.fileInput?.nativeElement.click();
    }
  }

  onFileSelected(event: Event): void {
    const input = event.target as HTMLInputElement;
    if (!input.files || !input.files[0]) {
      return;
    }

    const file = input.files[0];
    if (!file.type.startsWith('image/')) {
      alert('Veuillez sélectionner une image.');
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      alert('L\'image doit faire moins de 5 Mo.');
      return;
    }

    this.revokePreview();
    this.selectedProfileFile = file;
    this.selectedProfilePreview = URL.createObjectURL(file);
  }

  getCurrentProfilePicture(): string | null {
    return this.selectedProfilePreview || this.user.profile_picture;
  }

  getRoleLabel(role: string | null): string {
    if (!role) {
      return 'Non défini';
    }
    switch (role.toUpperCase()) {
      case 'RECRUTEUR':
        return 'Recruteur';
      case 'CANDIDAT':
        return 'Candidat';
      case 'ADMIN':
        return 'Administrateur';
      default:
        return role.charAt(0).toUpperCase() + role.slice(1).toLowerCase();
    }
  }

  ngOnDestroy(): void {
    this.revokePreview();
  }

  private resetSelection(revokePreview = true): void {
    if (revokePreview) {
      this.revokePreview();
    }
    this.selectedProfileFile = null;
    this.selectedProfilePreview = null;
    if (this.fileInput) {
      this.fileInput.nativeElement.value = '';
    }
  }

  private revokePreview(): void {
    if (this.selectedProfilePreview) {
      URL.revokeObjectURL(this.selectedProfilePreview);
    }
  }
}

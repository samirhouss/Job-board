import {AfterViewInit, Component, ElementRef, OnDestroy, OnInit, ViewChild} from '@angular/core';
import {Router, RouterLink} from '@angular/router';
import {CommonModule} from '@angular/common';
import {ButtonComponent} from '../../shared/components/button/button.component';
import {AuthService} from '../../services/auth-service';
import {Subscription} from 'rxjs';

@Component({
  selector: 'app-nav-bar',
  imports: [
    RouterLink,
    CommonModule,
    ButtonComponent
  ],
  templateUrl: './nav-bar.html',
  styleUrl: './nav-bar.css',
  standalone: true
})
export class NavBar implements OnInit, OnDestroy, AfterViewInit {
  @ViewChild('navbar') navbar?: ElementRef<HTMLElement>;
  isMobileMenuOpen = false;
  isLoggedIn = false;
  userRole: string | null = null;
  private authSubscription?: Subscription;
  private resizeObserver?: ResizeObserver;
  private resizeListener?: () => void;

  constructor(
    private router: Router,
    private authService: AuthService
  ) {}

  ngOnInit() {
    // S'abonner aux changements d'état de connexion
    this.authSubscription = this.authService.isLoggedIn$.subscribe(loggedIn => {
      this.isLoggedIn = loggedIn;
      if (loggedIn) {
        this.userRole = this.authService.getUserRole();
      } else {
        this.userRole = null;
      }
    });
  }

  ngAfterViewInit(): void {
    if (!this.navbar) {
      return;
    }

    this.syncNavbarHeight(this.navbar.nativeElement.offsetHeight);
    const win = this.getWindow();
    if (!win) {
      return;
    }

    if ('ResizeObserver' in win && win.ResizeObserver) {
      this.resizeObserver = new win.ResizeObserver(entries => {
        for (const entry of entries) {
          const borderSize = entry.borderBoxSize as ResizeObserverSize | ResizeObserverSize[] | undefined;
          let height = 0;

          if (borderSize) {
            if (Array.isArray(borderSize)) {
              height = borderSize[0]?.blockSize ?? 0;
            } else {
              height = borderSize.blockSize;
            }
          }

          if (!height) {
            height = entry.contentRect.height;
          }

          this.syncNavbarHeight(height);
        }
      });
      this.resizeObserver.observe(this.navbar.nativeElement);
    } else {
      this.resizeListener = () => this.syncNavbarHeight(this.navbar?.nativeElement.offsetHeight ?? 0);
      win.addEventListener('resize', this.resizeListener);
    }
  }

  ngOnDestroy() {
    this.authSubscription?.unsubscribe();
    this.resizeObserver?.disconnect();
    const win = this.getWindow();
    if (win && this.resizeListener) {
      win.removeEventListener('resize', this.resizeListener);
    }
    const doc = this.getDocument();
    if (doc) {
      doc.documentElement.style.setProperty('--app-navbar-height', '0px');
    }
  }

  toggleMobileMenu() {
    this.isMobileMenuOpen = !this.isMobileMenuOpen;
    this.scheduleNavbarHeightSync();
  }

  closeMobileMenu(): void {
    this.isMobileMenuOpen = false;
    this.scheduleNavbarHeightSync();
  }

  navigateToLogin() {
    this.closeMobileMenu();
    this.router.navigate(['/login']);
  }

  navigateToProfile() {
    this.closeMobileMenu();
    this.router.navigate(['/profile']);
  }

  navigateToRegister() {
    this.closeMobileMenu();
    this.router.navigate(['/register']);
  }

  navigateToAddJob() {
    this.closeMobileMenu();
  }

  navigateToCandidateCandidatures() {
    this.closeMobileMenu();
  }

  navigateToCandidatures() {
    this.closeMobileMenu();
  }

  navigateToMessages() {
    this.closeMobileMenu();
  }

  navigateToAdminPanel() {
    this.closeMobileMenu();
  }

  logout() {
    this.closeMobileMenu();
    this.authService.logout();
    this.router.navigate(['/login']);
  }

  isRecruiter(): boolean {
    return this.userRole === 'RECRUTEUR';
  }

  isCandidate(): boolean {
    return this.userRole === 'CANDIDAT';
  }

  isAdmin(): boolean {
    return this.userRole === 'ADMIN';
  }

  private scheduleNavbarHeightSync(): void {
    Promise.resolve().then(() => {
      if (this.navbar) {
        this.syncNavbarHeight(this.navbar.nativeElement.offsetHeight);
      }
    });
  }

  private syncNavbarHeight(height: number): void {
    const doc = this.getDocument();
    if (!doc) {
      return;
    }
    const normalizedHeight = Math.max(0, Math.round(height));
    doc.documentElement.style.setProperty('--app-navbar-height', `${normalizedHeight}px`);
  }

  private getWindow(): (Window & typeof globalThis) | null {
    return typeof window === 'undefined' ? null : window;
  }

  private getDocument(): Document | null {
    return typeof document === 'undefined' ? null : document;
  }
}

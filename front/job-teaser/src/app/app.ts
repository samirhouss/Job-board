import { Component, OnDestroy, signal } from '@angular/core';
import { Router, RouterOutlet, NavigationEnd } from '@angular/router';
import { CommonModule } from '@angular/common';
import { Subscription } from 'rxjs';
import { filter } from 'rxjs/operators';
import { NavBar } from './layout/nav-bar/nav-bar';
import { FooterComponent } from './layout/footer/footer';

@Component({
  selector: 'app-root',
  imports: [
    CommonModule,
    RouterOutlet,
    NavBar,
    FooterComponent
  ],
  templateUrl: './app.html',
  styleUrl: './app.css',
  standalone: true
})
export class App implements OnDestroy {
  protected readonly title = signal('job-teaser');
  readonly isAdminRoute = signal(false);
  readonly isAuthRoute = signal(false);
  private readonly navigationSubscription: Subscription;

  constructor(private router: Router) {
    this.navigationSubscription = this.router.events
      .pipe(filter((event): event is NavigationEnd => event instanceof NavigationEnd))
      .subscribe((event) => {
        const url = event.urlAfterRedirects;
        this.isAdminRoute.set(url.startsWith('/admin'));
        this.isAuthRoute.set(this.computeAuthRoute(url));
      });

    this.isAdminRoute.set(this.router.url.startsWith('/admin'));
    this.isAuthRoute.set(this.computeAuthRoute(this.router.url));
  }

  ngOnDestroy(): void {
    this.navigationSubscription.unsubscribe();
  }

  private computeAuthRoute(url: string): boolean {
    return url.startsWith('/login') || url.startsWith('/register');
  }

}

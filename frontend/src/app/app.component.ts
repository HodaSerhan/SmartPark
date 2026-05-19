import { Component } from '@angular/core';
import { AuthService } from './services/auth.service';
import { Router } from '@angular/router';

@Component({
  selector: 'app-root',
  template: `
  <div class="app-shell" dir="rtl" *ngIf="auth.isLoggedIn; else loginView">
    <aside class="sidebar">
      <div class="sidebar-logo">
        <span class="logo-icon">🅿️</span>
        <div class="logo-text">
          <div class="logo-title">SmartPark</div>
          <div class="logo-sub">מערכת חניה חכמה</div>
        </div>
      </div>

      <div class="user-chip">
        <div class="uc-avatar">{{ auth.currentUser?.name?.charAt(0) }}</div>
        <div class="uc-info">
          <div class="uc-name">{{ auth.currentUser?.name }}</div>
          <div class="uc-role">{{ roleLabel }}</div>
        </div>
      </div>

      <nav class="sidebar-nav">
        <!-- נהג -->
        <ng-container *ngIf="auth.isDriver">
          <a routerLink="/portal" routerLinkActive="active" class="nav-link">
            <span class="nav-icon">🧠</span> חיפוש חניה
          </a>
        </ng-container>

        <!-- מנהל + עיר -->
        <ng-container *ngIf="auth.isAdmin || auth.isCity">
          <a routerLink="/dashboard" routerLinkActive="active" class="nav-link">
            <span class="nav-icon">📊</span> לוח בקרה
          </a>
          <a routerLink="/map" routerLinkActive="active" class="nav-link">
            <span class="nav-icon">🗺️</span> מפת חניון
          </a>
          <a routerLink="/sessions" routerLinkActive="active" class="nav-link">
            <span class="nav-icon">🚗</span> חניות פעילות
          </a>
        </ng-container>

        <!-- מנהל בלבד -->
        <ng-container *ngIf="auth.isAdmin">
          <a routerLink="/vehicles" routerLinkActive="active" class="nav-link">
            <span class="nav-icon">🔑</span> רכבים
          </a>
          <a routerLink="/alerts" routerLinkActive="active" class="nav-link">
            <span class="nav-icon">🔔</span> התראות
          </a>
          <div class="nav-divider"></div>
          <a routerLink="/portal" routerLinkActive="active" class="nav-link nav-portal">
            <span class="nav-icon">👤</span> פורטל נהג
          </a>
        </ng-container>
      </nav>

      <div class="sidebar-footer">
        <div class="db-status"><span class="db-dot"></span> MySQL מחובר</div>
        <div class="db-info">localhost:3306/smart_parking</div>
        <button class="btn-logout-side" (click)="auth.logout()">יציאה</button>
      </div>
    </aside>
    <main class="main-content">
      <router-outlet></router-outlet>
    </main>
  </div>

  <ng-template #loginView>
    <router-outlet></router-outlet>
  </ng-template>`,
  styleUrls: ['./app.component.scss']
})
export class AppComponent {
  constructor(public auth: AuthService) {}
  get roleLabel(): string {
    const map: Record<string, string> = { admin:'מנהל מערכת', driver:'נהג', city:'רשות עירונית' };
    return map[this.auth.currentUser?.role || ''] || '';
  }
}

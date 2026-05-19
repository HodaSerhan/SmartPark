import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { BehaviorSubject, Observable, tap } from 'rxjs';
import { map } from 'rxjs/operators';
import { Router } from '@angular/router';
import { environment } from '../../environments/environment';
import { User, AuthResponse } from '../models/parking.models';

@Injectable({ providedIn: 'root' })
export class AuthService {
  private api = environment.apiUrl;
  private userSubject = new BehaviorSubject<User | null>(this.loadUser());
  user$ = this.userSubject.asObservable();

  constructor(private http: HttpClient, private router: Router) {}

  private loadUser(): User | null {
    try { return JSON.parse(localStorage.getItem('sp_user') || 'null'); } catch { return null; }
  }

  get currentUser(): User | null { return this.userSubject.value; }
  get token(): string | null { return localStorage.getItem('sp_token'); }
  get isLoggedIn(): boolean { return !!this.token; }
  get isAdmin(): boolean { return this.currentUser?.role === 'admin'; }
  get isCity(): boolean  { return this.currentUser?.role === 'city'; }
  get isDriver(): boolean{ return this.currentUser?.role === 'driver'; }

  login(email: string, password: string): Observable<AuthResponse> {
    return this.http.post<any>(`${this.api}/auth/login`, { email, password }).pipe(
      map(r => r.data),
      tap(data => this.setSession(data))
    );
  }

  register(full_name: string, email: string, password: string, phone?: string): Observable<AuthResponse> {
    return this.http.post<any>(`${this.api}/auth/register`, { full_name, email, password, phone }).pipe(
      map(r => r.data),
      tap(data => this.setSession(data))
    );
  }

  private setSession(data: AuthResponse): void {
    localStorage.setItem('sp_token', data.token);
    localStorage.setItem('sp_user', JSON.stringify(data.user));
    this.userSubject.next(data.user);
  }

  logout(): void {
    localStorage.removeItem('sp_token');
    localStorage.removeItem('sp_user');
    this.userSubject.next(null);
    this.router.navigate(['/login']);
  }
}

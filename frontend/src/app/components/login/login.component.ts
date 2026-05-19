import { Component } from '@angular/core';
import { Router } from '@angular/router';
import { AuthService } from '../../services/auth.service';

@Component({
  selector: 'app-login',
  templateUrl: './login.component.html',
  styleUrls: ['./login.component.scss']
})
export class LoginComponent {
  mode: 'login' | 'register' = 'login';
  email = ''; password = ''; fullName = ''; phone = '';
  loading = false; error = '';

  // חשבונות דמו מוכנים
  demoAccounts = [
    { label: 'מנהל מערכת', email: 'admin@smartpark.com', password: 'password', role: 'admin', icon: '⚙️' },
    { label: 'נהג (דוד)',   email: 'david@smartpark.com', password: 'password', role: 'driver',icon: '🚗' },
    { label: 'רשות עירונית',email: 'city@smartpark.com',  password: 'password', role: 'city',  icon: '🏛️' },
  ];

  constructor(private auth: AuthService, private router: Router) {}

  submit(): void {
    this.error = ''; this.loading = true;
    if (this.mode === 'login') {
      this.auth.login(this.email, this.password).subscribe({
        next: () => this.redirect(),
        error: e => { this.error = e.error?.error || 'שגיאת התחברות'; this.loading = false; }
      });
    } else {
      this.auth.register(this.fullName, this.email, this.password, this.phone).subscribe({
        next: () => this.redirect(),
        error: e => { this.error = e.error?.error || 'שגיאת הרשמה'; this.loading = false; }
      });
    }
  }

  loginDemo(acc: any): void {
    this.loading = true; this.error = '';
    this.auth.login(acc.email, acc.password).subscribe({
      next: () => this.redirect(),
      error: e => { this.error = e.error?.error || 'שגיאה'; this.loading = false; }
    });
  }

  private redirect(): void {
    const role = this.auth.currentUser?.role;
    if (role === 'driver') this.router.navigate(['/portal']);
    else this.router.navigate(['/dashboard']);
  }
}

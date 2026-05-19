import { NgModule } from '@angular/core';
import { BrowserModule } from '@angular/platform-browser';
import { HttpClientModule, HTTP_INTERCEPTORS } from '@angular/common/http';
import { FormsModule } from '@angular/forms';
import { RouterModule, Routes } from '@angular/router';
import { CommonModule } from '@angular/common';

import { AppComponent }       from './app.component';
import { LoginComponent }     from './components/login/login.component';
import { UserPortalComponent } from './components/user-portal/user-portal.component';
import { AuthGuard }          from './guards/auth.guard';
import { AuthInterceptor }    from './services/parking.service';

// Lazy-loadable admin components (inline for simplicity)
import { DashboardComponent }  from './components/dashboard/dashboard.component';
import { ParkingMapComponent } from './components/parking-map/parking-map.component';
import { SessionsComponent }   from './components/sessions/sessions.component';
import { VehiclesComponent }   from './components/vehicles/vehicles.component';
import { AlertsComponent }     from './components/alerts/alerts.component';

const routes: Routes = [
  { path: '', redirectTo: 'login', pathMatch: 'full' },
  { path: 'login', component: LoginComponent },
  { path: 'portal',    component: UserPortalComponent, canActivate: [AuthGuard] },
  { path: 'dashboard', component: DashboardComponent,  canActivate: [AuthGuard], data: { roles: ['admin','city'] } },
  { path: 'map',       component: ParkingMapComponent, canActivate: [AuthGuard], data: { roles: ['admin','city'] } },
  { path: 'sessions',  component: SessionsComponent,   canActivate: [AuthGuard], data: { roles: ['admin','city'] } },
  { path: 'vehicles',  component: VehiclesComponent,   canActivate: [AuthGuard], data: { roles: ['admin'] } },
  { path: 'alerts',    component: AlertsComponent,     canActivate: [AuthGuard], data: { roles: ['admin'] } },
  { path: '**', redirectTo: 'login' }
];

@NgModule({
  declarations: [
    AppComponent, LoginComponent, UserPortalComponent,
    DashboardComponent, ParkingMapComponent, SessionsComponent,
    VehiclesComponent, AlertsComponent
  ],
  imports: [
    BrowserModule, CommonModule, HttpClientModule,
    FormsModule, RouterModule.forRoot(routes)
  ],
  providers: [
    { provide: HTTP_INTERCEPTORS, useClass: AuthInterceptor, multi: true }
  ],
  bootstrap: [AppComponent]
})
export class AppModule {}

import { Injectable } from '@angular/core';
import { HttpClient, HttpInterceptor, HttpRequest, HttpHandler } from '@angular/common/http';
import { Observable } from 'rxjs';
import { map } from 'rxjs/operators';
import { environment } from '../../environments/environment';
import { ParkingZone, ParkingSpot, ParkingSession, DashboardStats, Alert, Vehicle, AlgoMatch } from '../models/parking.models';

@Injectable({ providedIn: 'root' })
export class ParkingService {
  private api = environment.apiUrl;
  constructor(private http: HttpClient) {}

  // Dashboard
  getDashboardStats(): Observable<DashboardStats> {
    return this.http.get<any>(`${this.api}/dashboard/stats`).pipe(map(r => r.data));
  }
  // Zones
  getZones(): Observable<ParkingZone[]> {
    return this.http.get<any>(`${this.api}/zones`).pipe(map(r => r.data));
  }
  // Spots
  getSpots(zoneId?: number): Observable<ParkingSpot[]> {
    const q = zoneId ? `?zone_id=${zoneId}` : '';
    return this.http.get<any>(`${this.api}/spots${q}`).pipe(map(r => r.data));
  }
  updateSpotStatus(id: number, status: string): Observable<any> {
    return this.http.put(`${this.api}/spots/${id}/status`, { status });
  }
  simulateChanges(): Observable<any> {
    return this.http.post(`${this.api}/spots/simulate`, {});
  }
  // Sessions
  getActiveSessions(): Observable<ParkingSession[]> {
    return this.http.get<any>(`${this.api}/sessions/active`).pipe(map(r => r.data));
  }
  getSessionHistory(limit = 50): Observable<ParkingSession[]> {
    return this.http.get<any>(`${this.api}/sessions/history?limit=${limit}`).pipe(map(r => r.data));
  }
  vehicleEntry(spot_id: number, license_plate: string, matched?: boolean): Observable<any> {
    return this.http.post(`${this.api}/sessions/entry`, { spot_id, license_plate, matched_by_algo: matched });
  }
  vehicleExit(id: number): Observable<any> {
    return this.http.put(`${this.api}/sessions/${id}/exit`, {});
  }
  reserveSpot(spot_id: number, license_plate: string, minutes: number): Observable<any> {
    return this.http.post(`${this.api}/sessions/reserve`, { spot_id, license_plate, minutes });
  }
  // Vehicles
  getVehicles(): Observable<Vehicle[]> {
    return this.http.get<any>(`${this.api}/vehicles`).pipe(map(r => r.data));
  }
  // Alerts
  getAlerts(): Observable<Alert[]> {
    return this.http.get<any>(`${this.api}/alerts`).pipe(map(r => r.data));
  }
  resolveAlert(id: number): Observable<any> {
    return this.http.put(`${this.api}/alerts/${id}/resolve`, {});
  }
  // Algorithm
  findBestParking(params: any): Observable<AlgoMatch[]> {
    return this.http.post<any>(`${this.api}/algorithm/match`, params).pipe(map(r => r.data));
  }
}

// HTTP Interceptor — מוסיף JWT לכל בקשה
@Injectable()
export class AuthInterceptor implements HttpInterceptor {
  intercept(req: HttpRequest<any>, next: HttpHandler): Observable<any> {
    const token = localStorage.getItem('sp_token');
    if (token) {
      req = req.clone({ setHeaders: { Authorization: `Bearer ${token}` } });
    }
    return next.handle(req);
  }
}

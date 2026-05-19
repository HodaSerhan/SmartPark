import { Component, OnInit } from '@angular/core';
import { ParkingService } from '../../services/parking.service';
import { AuthService } from '../../services/auth.service';
import { ParkingZone, ParkingSpot, AlgoMatch } from '../../models/parking.models';

type Step = 1 | 2 | 3 | 4 | 'success';

@Component({
  selector: 'app-user-portal',
  templateUrl: './user-portal.component.html',
  styleUrls: ['./user-portal.component.scss']
})
export class UserPortalComponent implements OnInit {
  step: Step = 1;
  zones: ParkingZone[] = [];
  spots: ParkingSpot[] = [];
  algoMatches: AlgoMatch[] = [];

  selectedZone: ParkingZone | null = null;
  selectedSpot: ParkingSpot | null = null;
  selectedMatch: AlgoMatch | null = null;

  licensePlate = '';
  selectedHours = 0;
  reserveMinutes = 15;
  ticketNumber = '';
  loading = false;
  algoLoading = false;
  submitting = false;
  error = '';
  mode: 'smart' | 'manual' = 'smart'; // smart = אלגוריתם, manual = ידני

  // פרמטרים לאלגוריתם
  userLat = 32.0741;
  userLng = 34.7922;
  destLat = 32.0853;
  destLng = 34.7818;
  maxDistance = 1000;
  maxPrice = 20;
  vehicleType = 'car';
  alpha = 0.5;
  beta = 0.3;
  gamma = 0.2;

  constructor(public auth: AuthService, private parking: ParkingService) {}

  ngOnInit(): void {
    this.loading = true;
    this.parking.getZones().subscribe(z => { this.zones = z; this.loading = false; });
  }

  // ===== מצב חכם — האלגוריתם מוצא =====
  runAlgorithm(): void {
    this.algoLoading = true;
    this.error = '';
    this.parking.findBestParking({
      origin_lat: this.userLat, origin_lng: this.userLng,
      dest_lat: this.destLat, dest_lng: this.destLng,
      vehicle_type: this.vehicleType,
      max_distance_m: this.maxDistance,
      max_price: this.maxPrice,
      priority_alpha: this.alpha,
      priority_beta: this.beta,
      priority_gamma: this.gamma,
      license_plate: this.licensePlate || 'לא ידוע',
    }).subscribe({
      next: matches => {
        this.algoMatches = matches || [];
        this.algoLoading = false;
        if (!this.algoMatches.length) this.error = 'לא נמצאה חניה מתאימה לאילוצים שלך';
      },
      error: e => { this.error = e.error?.error || 'שגיאה'; this.algoLoading = false; }
    });
  }

  selectAlgoMatch(match: AlgoMatch): void {
    this.selectedMatch = match;
    this.step = 3;
  }

  // ===== מצב ידני — המשתמש בוחר =====
  selectZone(zone: ParkingZone): void {
    if (zone.available === 0) return;
    this.selectedZone = zone;
    this.loading = true;
    this.parking.getSpots(zone.id).subscribe(s => { this.spots = s; this.loading = false; this.step = 2; });
  }

  selectSpot(spot: ParkingSpot): void {
    if (spot.status !== 'available') return;
    this.selectedSpot = spot;
    this.step = 3;
  }

  // ===== אישור ושמירה =====
  confirmParking(): void {
    if (!this.licensePlate.trim()) { this.error = 'יש להזין לוחית רישוי'; return; }
    const spotId = this.selectedMatch?.spotId || this.selectedSpot?.id;
    if (!spotId) return;
    this.submitting = true; this.error = '';
    this.parking.vehicleEntry(spotId, this.licensePlate, !!this.selectedMatch).subscribe({
      next: res => { this.ticketNumber = res.data.ticket_number; this.step = 'success'; this.submitting = false; },
      error: e => { this.error = e.error?.error || 'שגיאה'; this.submitting = false; }
    });
  }

  reset(): void {
    this.step = 1; this.selectedZone = null; this.selectedSpot = null;
    this.selectedMatch = null; this.licensePlate = ''; this.algoMatches = [];
    this.error = ''; this.ticketNumber = '';
  }

  get spotsByFloor(): { floor: number; spots: ParkingSpot[] }[] {
    const floors = [...new Set(this.spots.map(s => s.floor_level))].sort();
    return floors.map(f => ({ floor: f, spots: this.spots.filter(s => s.floor_level === f) }));
  }

  get estimatedCost(): string {
    const rate = this.selectedMatch?.hourlyRate || this.selectedSpot?.hourly_rate || 0;
    if (!this.selectedHours) return `₪${rate}/שעה`;
    return `₪${(rate * this.selectedHours).toFixed(2)}`;
  }

  getCostColor(cost: number): string {
    if (cost < 20) return 'green'; if (cost < 50) return 'yellow'; return 'red';
  }
  getTypeLabel(t: string): string {
    const m: Record<string,string> = {car:'🚗 רכב',motorcycle:'🏍️ אופנוע',truck:'🚚 משאית',electric:'⚡ חשמלי'};
    return m[t] || t;
  }
  formatDist(m: number): string { return m >= 1000 ? `${(m/1000).toFixed(1)} ק"מ` : `${m} מ'`; }
}

export interface User {
  id: number; name: string; email: string;
  role: 'driver' | 'admin' | 'city'; phone?: string;
}
export interface AuthResponse { token: string; user: User; }

export interface ParkingZone {
  id: number; zone_name: string; zone_code: string;
  total_spots: number; occupied: number; available: number;
  reserved: number; maintenance: number; occupancy_pct: number;
  zone_type: 'standard'|'premium'|'disabled'|'electric';
  hourly_rate: number; is_active: boolean;
  location_lat?: number; location_lng?: number;
}
export interface ParkingSpot {
  id: number; zone_id: number; zone_name: string; zone_code: string;
  spot_number: string; spot_type: string;
  status: 'available'|'occupied'|'reserved'|'maintenance';
  floor_level: number; sensor_id: string;
  current_vehicle?: string; parked_since?: string;
  minutes_parked?: number; hourly_rate: number;
  location_lat?: number; location_lng?: number;
}
export interface ParkingSession {
  id: number; spot_id: number; spot_number: string;
  zone_name: string; zone_code: string; license_plate: string;
  entry_time: string; exit_time?: string;
  duration_minutes?: number; amount_charged: number;
  current_charge?: number; payment_status: string;
  ticket_number: string; matched_by_algo?: boolean;
}
export interface AlgoMatch {
  requestId: string; spotId: number; spotNumber: string;
  zoneName: string; zoneCode: string; hourlyRate: number;
  cost: number; driveDistanceM: number; walkDistanceM: number;
  floor: number; lat: number; lng: number;
}
export interface DashboardStats {
  spots: { total_spots:number; available:number; occupied:number; reserved:number; maintenance:number; occupancy_pct:number; };
  revenue: { today:number; this_week:number; this_month:number; };
  active_sessions: number; unresolved_alerts: number;
  algo_stats: { total:number; by_algo:number; };
  zone_stats: any[]; hourly_entries: any[];
}
export interface Alert {
  id:number; alert_type:string; spot_id?:number; zone_id?:number;
  spot_number?:string; zone_name?:string; message:string;
  severity:'low'|'medium'|'high'|'critical';
  is_resolved:boolean; created_at:string;
}
export interface Vehicle {
  id:number; license_plate:string; vehicle_type:string;
  owner_name?:string; owner_phone?:string; is_registered:boolean;
  subscription_type:string; total_visits:number; total_spent:number; last_visit?:string;
}

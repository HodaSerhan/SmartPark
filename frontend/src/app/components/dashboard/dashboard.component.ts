// dashboard.component.ts
import { Component, OnInit, OnDestroy } from '@angular/core';
import { ParkingService } from '../../services/parking.service';
import { DashboardStats } from '../../models/parking.models';
import { interval, Subscription } from 'rxjs';
import { switchMap } from 'rxjs/operators';

export { DashboardComponent };

@Component({ selector:'app-dashboard', templateUrl:'./dashboard.component.html', styleUrls:['./dashboard.component.scss'] })
class DashboardComponent implements OnInit, OnDestroy {
  stats: DashboardStats | null = null;
  loading = true;
  private sub?: Subscription;
  constructor(private ps: ParkingService) {}
  ngOnInit() { this.load(); this.sub = interval(10000).pipe(switchMap(()=>this.ps.getDashboardStats())).subscribe(d=>this.stats=d); }
  load() { this.ps.getDashboardStats().subscribe({next:d=>{this.stats=d;this.loading=false},error:()=>this.loading=false}); }
  get occColor() { if(!this.stats)return'#64748b'; const p=this.stats.spots.occupancy_pct; return p>=80?'#ef4444':p>=60?'#f97316':p>=40?'#eab308':'#22c55e'; }
  barColor(p:number){return p>=80?'#ef4444':p>=60?'#f97316':'#3b82f6';}
  fmt(v:number){return`₪${(v||0).toFixed(2)}`;}
  ngOnDestroy(){this.sub?.unsubscribe();}
}

// parking-map.component.ts
import { Component, OnInit, OnDestroy } from '@angular/core';
import { ParkingService } from '../../services/parking.service';
import { ParkingZone, ParkingSpot } from '../../models/parking.models';
import { interval, Subscription } from 'rxjs';
export { ParkingMapComponent };
@Component({ selector:'app-parking-map', templateUrl:'./parking-map.component.html', styleUrls:['./parking-map.component.scss'] })
class ParkingMapComponent implements OnInit, OnDestroy {
  zones: ParkingZone[] = []; spots: ParkingSpot[] = [];
  selZone: ParkingZone|null=null; selSpot: ParkingSpot|null=null;
  loading=true; simulating=false; private sim?: Subscription;
  constructor(private ps: ParkingService){}
  ngOnInit(){this.ps.getZones().subscribe(z=>{this.zones=z;if(z.length)this.selectZone(z[0]);this.loading=false});}
  selectZone(z:ParkingZone){this.selZone=z;this.selSpot=null;this.ps.getSpots(z.id).subscribe(s=>this.spots=s);}
  get byFloor():{floor:number;spots:ParkingSpot[]}[]{const fs=[...new Set(this.spots.map(s=>s.floor_level))].sort();return fs.map(f=>({floor:f,spots:this.spots.filter(s=>s.floor_level===f)}));}
  startSim(){this.simulating=true;this.sim=interval(2000).subscribe(()=>this.ps.simulateChanges().subscribe(()=>{if(this.selZone)this.selectZone(this.selZone);}));}
  stopSim(){this.simulating=false;this.sim?.unsubscribe();}
  statusLabel(s:string){const m:Record<string,string>={available:'פנוי',occupied:'תפוס',reserved:'שמור',maintenance:'תחזוקה'};return m[s]||s;}
  typeLabel(t:string){const m:Record<string,string>={standard:'רגיל',premium:'פרימיום',disabled:'נכים',electric:'חשמלי'};return m[t]||t;}
  fmtMin(m?:number){if(!m)return'—';const h=Math.floor(m/60);return h?`${h}ש' ${m%60}ד'`:`${m} דק'`;}
  ngOnDestroy(){this.sim?.unsubscribe();}
}

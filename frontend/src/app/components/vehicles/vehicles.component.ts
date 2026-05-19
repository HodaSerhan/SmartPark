// vehicles.component.ts
import { Component, OnInit } from '@angular/core';
import { ParkingService } from '../../services/parking.service';
import { Vehicle } from '../../models/parking.models';
export { VehiclesComponent };
@Component({ selector:'app-vehicles',
  template:`<div class="page" dir="rtl">
  <div class="page-header"><h1>🔑 רכבים</h1></div>
  <input class="search" type="text" [(ngModel)]="q" (input)="filter()" placeholder="חיפוש לפי לוחית...">
  <div class="table-wrap"><table class="tbl">
    <thead><tr><th>סוג</th><th>לוחית</th><th>בעלים</th><th>מנוי</th><th>ביקורים</th><th>שולם</th></tr></thead>
    <tbody>
      <tr *ngFor="let v of filtered">
        <td>{{icon(v.vehicle_type)}}</td>
        <td><span class="plate-sm">{{v.license_plate}}</span></td>
        <td>{{v.owner_name||'—'}}</td>
        <td><span class="badge" [class.b-gold]="v.subscription_type!=='none'">{{subLabel(v.subscription_type)}}</span></td>
        <td class="center">{{v.total_visits||0}}</td>
        <td class="amount">₪{{(v.total_spent||0).toFixed(2)}}</td>
      </tr>
    </tbody>
  </table></div></div>`,
  styleUrls:['./vehicles.component.scss']
})
class VehiclesComponent implements OnInit {
  all: Vehicle[]=[]; filtered: Vehicle[]=[]; q='';
  constructor(private ps: ParkingService){}
  ngOnInit(){this.ps.getVehicles().subscribe(d=>{this.all=d;this.filtered=d;});}
  filter(){const t=this.q.toLowerCase();this.filtered=this.all.filter(v=>v.license_plate.toLowerCase().includes(t)||(v.owner_name||'').toLowerCase().includes(t));}
  icon(t:string){const m:Record<string,string>={car:'🚗',motorcycle:'🏍️',truck:'🚚',electric:'⚡'};return m[t]||'🚗';}
  subLabel(s:string){const m:Record<string,string>={none:'ללא',monthly:'חודשי',annual:'שנתי'};return m[s]||s;}
}

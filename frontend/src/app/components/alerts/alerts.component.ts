import { Component, OnInit } from '@angular/core';
import { ParkingService } from '../../services/parking.service';
import { Alert } from '../../models/parking.models';
export { AlertsComponent };
@Component({ selector:'app-alerts',
  template:`<div class="page" dir="rtl">
  <div class="page-header"><h1>🔔 התראות</h1></div>
  <div class="alerts-list">
    <div *ngFor="let a of alerts" class="alert-card sev-{{a.severity}}" [class.done]="a.is_resolved">
      <div class="ai">{{aIcon(a.alert_type)}}</div>
      <div class="ab">
        <div class="am">{{a.message}}</div>
        <div class="ameta">
          <span>{{aLabel(a.alert_type)}}</span>
          <span *ngIf="a.zone_name">📍 {{a.zone_name}}</span>
          <span>{{fmtDate(a.created_at)}}</span>
        </div>
      </div>
      <span class="sev-badge sev-{{a.severity}}">{{sevLabel(a.severity)}}</span>
      <button *ngIf="!a.is_resolved" class="btn-res" (click)="resolve(a)">פתור ✓</button>
      <span *ngIf="a.is_resolved" class="done-tag">✅ טופל</span>
    </div>
    <div *ngIf="!alerts.length" class="empty">אין התראות</div>
  </div></div>`,
  styleUrls:['./alerts.component.scss']
})
class AlertsComponent implements OnInit {
  alerts: Alert[]=[];
  constructor(private ps: ParkingService){}
  ngOnInit(){this.ps.getAlerts().subscribe(d=>this.alerts=d);}
  resolve(a:Alert){this.ps.resolveAlert(a.id).subscribe(()=>a.is_resolved=true);}
  aIcon(t:string){const m:Record<string,string>={overstay:'⏰',sensor_error:'📡',full_zone:'🔴',violation:'⚠️',maintenance:'🔧'};return m[t]||'❗';}
  aLabel(t:string){const m:Record<string,string>={overstay:'חריגת זמן',sensor_error:'תקלת חיישן',full_zone:'אזור מלא',violation:'הפרה',maintenance:'תחזוקה'};return m[t]||t;}
  sevLabel(s:string){const m:Record<string,string>={low:'נמוך',medium:'בינוני',high:'גבוה',critical:'קריטי'};return m[s]||s;}
  fmtDate(d:string){if(!d)return'';const dt=new Date(d);return dt.toLocaleDateString('he-IL')+' '+dt.toLocaleTimeString('he-IL',{hour:'2-digit',minute:'2-digit'});}
}

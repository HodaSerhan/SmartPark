// sessions.component.ts
import { Component, OnInit } from '@angular/core';
import { ParkingService } from '../../services/parking.service';
import { ParkingSession } from '../../models/parking.models';
export { SessionsComponent };
@Component({ selector:'app-sessions', templateUrl:'./sessions.component.html', styleUrls:['./sessions.component.scss'] })
class SessionsComponent implements OnInit {
  active: ParkingSession[]=[];  hist: ParkingSession[]=[];
  tab:'active'|'history'='active'; loading=true;
  constructor(private ps: ParkingService){}
  ngOnInit(){this.load();}
  load(){this.ps.getActiveSessions().subscribe(d=>{this.active=d;this.loading=false;});this.ps.getSessionHistory().subscribe(d=>this.hist=d);}
  exit(s:ParkingSession){if(confirm(`לסיים חניה ${s.license_plate}?`))this.ps.vehicleExit(s.id).subscribe(r=>{alert(`✅ ${r.data.duration_minutes} דק' | ₪${r.data.amount_charged}`);this.load();});}
  fmtDate(d:string){if(!d)return'—';const dt=new Date(d);return dt.toLocaleDateString('he-IL')+' '+dt.toLocaleTimeString('he-IL',{hour:'2-digit',minute:'2-digit'});}
  fmtMin(m?:number){if(!m)return'—';const h=Math.floor(m/60);return h?`${h}ש' ${m%60}ד'`:`${m} דק'`;}
}

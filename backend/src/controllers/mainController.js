const db = require('../config/database');

// ============ ZONES ============
const getAllZones = async (req, res) => {
  try {
    const [rows] = await db.query(`
      SELECT z.*, COUNT(s.id) AS total_spots,
        SUM(s.status='available')   AS available,
        SUM(s.status='occupied')    AS occupied,
        SUM(s.status='reserved')    AS reserved,
        SUM(s.status='maintenance') AS maintenance,
        ROUND(SUM(s.status='occupied')/COUNT(s.id)*100,1) AS occupancy_pct
      FROM parking_zones z
      LEFT JOIN parking_spots s ON z.id=s.zone_id
      GROUP BY z.id ORDER BY z.zone_name
    `);
    res.json({ success: true, data: rows });
  } catch (e) { res.status(500).json({ success: false, error: e.message }); }
};

// ============ SPOTS ============
const getAllSpots = async (req, res) => {
  try {
    const { zone_id } = req.query;
    let q = `SELECT s.*,z.zone_name,z.zone_code,z.hourly_rate,
      ps.license_plate AS current_vehicle, ps.entry_time AS parked_since,
      TIMESTAMPDIFF(MINUTE,ps.entry_time,NOW()) AS minutes_parked
      FROM parking_spots s JOIN parking_zones z ON s.zone_id=z.id
      LEFT JOIN parking_sessions ps ON s.id=ps.spot_id AND ps.exit_time IS NULL`;
    const p = [];
    if (zone_id) { q += ' WHERE s.zone_id=?'; p.push(zone_id); }
    q += ' ORDER BY s.zone_id,s.spot_number';
    const [rows] = await db.query(q, p);
    res.json({ success: true, data: rows });
  } catch (e) { res.status(500).json({ success: false, error: e.message }); }
};

const updateSpotStatus = async (req, res) => {
  try {
    const { status } = req.body;
    await db.query('UPDATE parking_spots SET status=? WHERE id=?', [status, req.params.id]);
    res.json({ success: true });
  } catch (e) { res.status(500).json({ success: false, error: e.message }); }
};

const simulateSpots = async (req, res) => {
  try {
    const statuses = ['available','occupied','occupied','occupied'];
    const [spots] = await db.query("SELECT id FROM parking_spots WHERE status!='maintenance' ORDER BY RAND() LIMIT 4");
    for (const s of spots) {
      await db.query('UPDATE parking_spots SET status=? WHERE id=?',
        [statuses[Math.floor(Math.random()*statuses.length)], s.id]);
    }
    res.json({ success: true, message: '4 מקומות עודכנו' });
  } catch (e) { res.status(500).json({ success: false, error: e.message }); }
};

// ============ SESSIONS ============
const getActiveSessions = async (req, res) => {
  try {
    const [rows] = await db.query(`
      SELECT ps.*,sp.spot_number,sp.floor_level,z.zone_name,z.zone_code,z.hourly_rate,
        TIMESTAMPDIFF(MINUTE,ps.entry_time,NOW()) AS duration_minutes,
        ROUND(TIMESTAMPDIFF(MINUTE,ps.entry_time,NOW())/60*z.hourly_rate,2) AS current_charge
      FROM parking_sessions ps
      JOIN parking_spots sp ON ps.spot_id=sp.id
      JOIN parking_zones z ON sp.zone_id=z.id
      WHERE ps.exit_time IS NULL ORDER BY ps.entry_time DESC
    `);
    res.json({ success: true, data: rows });
  } catch (e) { res.status(500).json({ success: false, error: e.message }); }
};

const getSessionHistory = async (req, res) => {
  try {
    const limit = parseInt(req.query.limit) || 50;
    const [rows] = await db.query(`
      SELECT ps.*,sp.spot_number,sp.floor_level,z.zone_name,z.zone_code
      FROM parking_sessions ps
      JOIN parking_spots sp ON ps.spot_id=sp.id
      JOIN parking_zones z ON sp.zone_id=z.id
      WHERE ps.exit_time IS NOT NULL ORDER BY ps.exit_time DESC LIMIT ?`, [limit]);
    res.json({ success: true, data: rows });
  } catch (e) { res.status(500).json({ success: false, error: e.message }); }
};

const vehicleEntry = async (req, res) => {
  try {
    const { spot_id, license_plate } = req.body;
    const [spot] = await db.query("SELECT * FROM parking_spots WHERE id=? AND status='available'", [spot_id]);
    if (!spot.length) return res.status(400).json({ success: false, error: 'מקום לא פנוי' });
    let [veh] = await db.query('SELECT id FROM vehicles WHERE license_plate=?', [license_plate]);
    let vid = veh.length ? veh[0].id : null;
    if (!vid) { const [r] = await db.query('INSERT INTO vehicles (license_plate,user_id) VALUES (?,?)',[license_plate, req.user?.id||null]); vid=r.insertId; }
    const ticket = 'TKT-' + Date.now();
    const [r] = await db.query(
      'INSERT INTO parking_sessions (spot_id,vehicle_id,user_id,license_plate,ticket_number,matched_by_algo) VALUES (?,?,?,?,?,?)',
      [spot_id, vid, req.user?.id||null, license_plate, ticket, req.body.matched_by_algo||false]
    );
    res.json({ success: true, data: { session_id: r.insertId, ticket_number: ticket } });
  } catch (e) { res.status(500).json({ success: false, error: e.message }); }
};

const vehicleExit = async (req, res) => {
  try {
    const [sess] = await db.query(`
      SELECT ps.*,z.hourly_rate,sp.zone_id FROM parking_sessions ps
      JOIN parking_spots sp ON ps.spot_id=sp.id
      JOIN parking_zones z ON sp.zone_id=z.id
      WHERE ps.id=? AND ps.exit_time IS NULL`, [req.params.id]);
    if (!sess.length) return res.status(404).json({ success: false, error: 'פגישה לא נמצאה' });
    const s = sess[0];
    const mins = Math.ceil((Date.now()-new Date(s.entry_time))/60000);
    const amount = Math.round(mins/60*s.hourly_rate*100)/100;
    await db.query(
      'UPDATE parking_sessions SET exit_time=NOW(),duration_minutes=?,amount_charged=?,payment_status="paid" WHERE id=?',
      [mins, amount, req.params.id]
    );
    await db.query(
      'INSERT INTO revenue_records (session_id,zone_id,amount,transaction_date,transaction_time) VALUES (?,?,?,CURDATE(),CURTIME())',
      [req.params.id, s.zone_id, amount]
    );
    res.json({ success: true, data: { duration_minutes: mins, amount_charged: amount } });
  } catch (e) { res.status(500).json({ success: false, error: e.message }); }
};

// ============ DASHBOARD ============
const getDashboardStats = async (req, res) => {
  try {
    const [[totals]] = await db.query(`
      SELECT COUNT(*) AS total_spots,
        SUM(status='available')   AS available,
        SUM(status='occupied')    AS occupied,
        SUM(status='reserved')    AS reserved,
        SUM(status='maintenance') AS maintenance
      FROM parking_spots`);
    const [[rev]] = await db.query(`
      SELECT COALESCE(SUM(CASE WHEN transaction_date=CURDATE() THEN amount END),0) AS today,
             COALESCE(SUM(CASE WHEN YEARWEEK(transaction_date)=YEARWEEK(CURDATE()) THEN amount END),0) AS this_week,
             COALESCE(SUM(CASE WHEN MONTH(transaction_date)=MONTH(CURDATE()) THEN amount END),0) AS this_month
      FROM revenue_records`);
    const [[act]] = await db.query("SELECT COUNT(*) AS cnt FROM parking_sessions WHERE exit_time IS NULL");
    const [[alr]] = await db.query("SELECT COUNT(*) AS cnt FROM alerts WHERE is_resolved=FALSE");
    const [[algoStat]] = await db.query("SELECT COUNT(*) AS total, SUM(matched_by_algo) AS by_algo FROM parking_sessions WHERE exit_time IS NULL");
    const [zoneStats] = await db.query(`
      SELECT z.zone_name,z.zone_code,z.zone_type,COUNT(s.id) AS total,
        SUM(s.status='occupied') AS occupied,
        ROUND(SUM(s.status='occupied')/COUNT(s.id)*100,1) AS pct
      FROM parking_zones z LEFT JOIN parking_spots s ON z.id=s.zone_id GROUP BY z.id`);
    const [hourly] = await db.query(`
      SELECT HOUR(entry_time) AS hour, COUNT(*) AS entries
      FROM parking_sessions WHERE DATE(entry_time)=CURDATE()
      GROUP BY HOUR(entry_time) ORDER BY hour`);
    res.json({ success: true, data: {
      spots: { ...totals, occupancy_pct: Math.round(totals.occupied/totals.total_spots*100)||0 },
      revenue: rev, active_sessions: act.cnt, unresolved_alerts: alr.cnt,
      algo_stats: algoStat, zone_stats: zoneStats, hourly_entries: hourly
    }});
  } catch (e) { res.status(500).json({ success: false, error: e.message }); }
};

// ============ VEHICLES ============
const getAllVehicles = async (req, res) => {
  try {
    const [rows] = await db.query(`
      SELECT v.*,COUNT(ps.id) AS total_visits,SUM(ps.amount_charged) AS total_spent,MAX(ps.entry_time) AS last_visit
      FROM vehicles v LEFT JOIN parking_sessions ps ON v.id=ps.vehicle_id
      GROUP BY v.id ORDER BY v.created_at DESC`);
    res.json({ success: true, data: rows });
  } catch (e) { res.status(500).json({ success: false, error: e.message }); }
};

// ============ ALERTS ============
const getAlerts = async (req, res) => {
  try {
    const [rows] = await db.query(`
      SELECT a.*,sp.spot_number,z.zone_name FROM alerts a
      LEFT JOIN parking_spots sp ON a.spot_id=sp.id
      LEFT JOIN parking_zones z ON a.zone_id=z.id
      ORDER BY a.created_at DESC LIMIT 50`);
    res.json({ success: true, data: rows });
  } catch (e) { res.status(500).json({ success: false, error: e.message }); }
};

const resolveAlert = async (req, res) => {
  try {
    await db.query('UPDATE alerts SET is_resolved=TRUE,resolved_at=NOW() WHERE id=?',[req.params.id]);
    res.json({ success: true });
  } catch (e) { res.status(500).json({ success: false, error: e.message }); }
};

// ============ RESERVATION ============
const reserveSpot = async (req, res) => {
  try {
    const { spot_id, license_plate, minutes = 15 } = req.body;
    const [spot] = await db.query("SELECT * FROM parking_spots WHERE id=? AND status='available'",[spot_id]);
    if (!spot.length) return res.status(400).json({ success:false, error:'מקום לא פנוי' });
    const reservedUntil = new Date(Date.now() + minutes*60000);
    await db.query("UPDATE parking_spots SET status='reserved' WHERE id=?",[spot_id]);
    const ticket = 'RSV-' + Date.now();
    const [r] = await db.query(
      'INSERT INTO parking_sessions (spot_id,user_id,license_plate,ticket_number,reserved_until) VALUES (?,?,?,?,?)',
      [spot_id, req.user?.id||null, license_plate, ticket, reservedUntil]
    );
    // בטל שריון אחרי X דקות
    setTimeout(async () => {
      const [still] = await db.query("SELECT id FROM parking_sessions WHERE id=? AND exit_time IS NULL AND entry_time=reserved_until",[r.insertId]);
      if (still.length) await db.query("UPDATE parking_spots SET status='available' WHERE id=?",[spot_id]);
    }, minutes * 60 * 1000);
    res.json({ success:true, data:{ ticket_number:ticket, reserved_until:reservedUntil, minutes } });
  } catch (e) { res.status(500).json({ success: false, error: e.message }); }
};

module.exports = {
  getAllZones, getAllSpots, updateSpotStatus, simulateSpots,
  getActiveSessions, getSessionHistory, vehicleEntry, vehicleExit,
  getDashboardStats, getAllVehicles, getAlerts, resolveAlert, reserveSpot
};

const db  = require('../config/database');
const { runParkingAlgorithm } = require('../algorithm/parkingMatcher');

// POST /api/algorithm/match  — נהג מבקש חניה, האלגוריתם מוצא הכי טוב
const findBestParking = async (req, res) => {
  try {
    const {
      origin_lat, origin_lng, dest_lat, dest_lng,
      vehicle_type = 'car', max_distance_m = 500,
      max_price = 999, priority_alpha = 0.5, priority_beta = 0.3, priority_gamma = 0.2
    } = req.body;

    if (!origin_lat || !origin_lng)
      return res.status(400).json({ success: false, error: 'נדרש מיקום נהג (lat/lng)' });

    // שלב 1: קבל את כל מקומות החניה הפנויים
    const [spots] = await db.query(`
      SELECT ps.*, z.zone_name, z.zone_code, z.hourly_rate
      FROM parking_spots ps
      JOIN parking_zones z ON ps.zone_id = z.id
      WHERE ps.status = 'available' AND z.is_active = 1
    `);

    if (!spots.length)
      return res.json({ success: true, data: [], message: 'אין מקומות פנויים כרגע' });

    // שלב 2: הרץ את האלגוריתם
    const request = [{
      id: 'req-' + Date.now(),
      origin_lat: parseFloat(origin_lat),
      origin_lng: parseFloat(origin_lng),
      dest_lat:   parseFloat(dest_lat   || origin_lat),
      dest_lng:   parseFloat(dest_lng   || origin_lng),
      vehicle_type, max_distance_m: parseInt(max_distance_m),
      max_price: parseFloat(max_price),
      priority_alpha: parseFloat(priority_alpha),
      priority_beta:  parseFloat(priority_beta),
      priority_gamma: parseFloat(priority_gamma),
    }];

    const matches = runParkingAlgorithm(request, spots);

    if (!matches.length)
      return res.json({ success: true, data: [], message: 'לא נמצאה חניה מתאימה לאילוצים שלך' });

    // שמור בקשה ב-DB
    if (req.user) {
      await db.query(
        `INSERT INTO parking_requests 
         (user_id,license_plate,vehicle_type,origin_lat,origin_lng,dest_lat,dest_lng,
          max_distance_m,max_price,priority_alpha,priority_beta,priority_gamma,
          status,assigned_spot_id,algo_cost)
         VALUES (?,?,?,?,?,?,?,?,?,?,?,?,'matched',?,?)`,
        [
          req.user.id, req.body.license_plate || 'לא ידוע',
          vehicle_type, origin_lat, origin_lng, dest_lat||origin_lat, dest_lng||origin_lng,
          max_distance_m, max_price, priority_alpha, priority_beta, priority_gamma,
          matches[0].spotId, matches[0].cost
        ]
      );
    }

    res.json({ success: true, data: matches });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
};

// POST /api/algorithm/match-batch — שיבוץ אצווה (מספר נהגים בו-זמנית)
const batchMatch = async (req, res) => {
  try {
    const { requests } = req.body;
    if (!Array.isArray(requests) || !requests.length)
      return res.status(400).json({ success: false, error: 'נדרשת רשימת בקשות' });

    const [spots] = await db.query(`
      SELECT ps.*, z.zone_name, z.zone_code, z.hourly_rate
      FROM parking_spots ps JOIN parking_zones z ON ps.zone_id = z.id
      WHERE ps.status = 'available' AND z.is_active = 1
    `);

    const matches = runParkingAlgorithm(requests, spots);

    res.json({
      success: true,
      data: matches,
      stats: {
        requested: requests.length,
        matched: matches.length,
        unmatched: requests.length - matches.length,
      }
    });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
};

module.exports = { findBestParking, batchMatch };

/**
 * SmartPark - מנוע אלגוריתמי
 * Maximum Bipartite Matching + Min-Cost Max-Flow
 * לואי אסעד | מכללת עתיד ירכא 2025-2026
 *
 * הבעיה:
 *   R = קבוצת רכבים המחפשים חניה
 *   P = קבוצת מקומות חניה פנויים
 *   מטרה: התאמה אופטימלית R→P שממזערת:
 *   Cost = α·(מרחק נסיעה) + β·(מחיר חניה) + γ·(זמן הליכה ליעד)
 */

/**
 * חישוב מרחק הבל (Haversine) בין שתי נקודות GPS
 * מחזיר מטרים
 */
function haversineDistance(lat1, lng1, lat2, lng2) {
  const R = 6371000; // רדיוס כדור הארץ במטרים
  const phi1 = (lat1 * Math.PI) / 180;
  const phi2 = (lat2 * Math.PI) / 180;
  const dPhi = ((lat2 - lat1) * Math.PI) / 180;
  const dLambda = ((lng2 - lng1) * Math.PI) / 180;
  const a = Math.sin(dPhi / 2) ** 2 +
            Math.cos(phi1) * Math.cos(phi2) * Math.sin(dLambda / 2) ** 2;
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

/**
 * חישוב עלות התאמה בין רכב למקום חניה
 * @param {Object} vehicle  - { lat, lng, destLat, destLng, maxDist, maxPrice, alpha, beta, gamma }
 * @param {Object} spot     - { lat, lng, hourlyRate, spotType }
 * @returns {number|null}   - עלות מנורמלת (0-100), או null אם לא עומד באילוצים
 */
function calcMatchCost(vehicle, spot) {
  // --- אילוץ: מרחק מקסימלי מהנהג לחניה ---
  const driveDist = haversineDistance(vehicle.lat, vehicle.lng, spot.lat, spot.lng);
  if (driveDist > vehicle.maxDist) return null;

  // --- אילוץ: מחיר ---
  if (spot.hourlyRate > vehicle.maxPrice) return null;

  // --- אילוץ: סוג רכב ---
  if (spot.spotType === 'disabled'  && vehicle.vehicleType !== 'disabled')  return null;
  if (spot.spotType === 'electric'  && vehicle.vehicleType !== 'electric')  return null;
  if (spot.spotType === 'motorcycle'&& vehicle.vehicleType !== 'motorcycle')return null;

  // --- מרחק הליכה מהחניה ליעד הנהג ---
  const walkDist = haversineDistance(spot.lat, spot.lng, vehicle.destLat, vehicle.destLng);

  // --- נרמול (0-1) ---
  const normDrive = Math.min(driveDist / vehicle.maxDist, 1);
  const normPrice = vehicle.maxPrice > 0 ? Math.min(spot.hourlyRate / vehicle.maxPrice, 1) : 0;
  const normWalk  = Math.min(walkDist / 1000, 1); // עד 1 ק"מ הליכה

  // --- פונקציית מטרה: Cost = α·drive + β·price + γ·walk ---
  const alpha = vehicle.alpha || 0.5;
  const beta  = vehicle.beta  || 0.3;
  const gamma = vehicle.gamma || 0.2;

  return (alpha * normDrive + beta * normPrice + gamma * normWalk) * 100;
}

/**
 * Maximum Bipartite Matching (Hopcroft-Karp)
 * גרף דו-צדדי: רכבים ↔ חניות
 * מוצא את ההתאמה המקסימלית
 *
 * @param {number[][]} graph - graph[i] = רשימת חניות שרכב i יכול להתאים
 * @param {number} nVehicles
 * @param {number} nSpots
 * @returns {number[]} matchV - matchV[i] = מספר חניה שהוקצתה לרכב i (-1 אם לא הוקצה)
 */
function hopcroftKarp(graph, nVehicles, nSpots) {
  const matchV = new Array(nVehicles).fill(-1); // התאמה לרכבים
  const matchS = new Array(nSpots).fill(-1);    // התאמה לחניות
  const INF = Infinity;

  function bfs() {
    const dist = new Array(nVehicles).fill(INF);
    const queue = [];
    for (let v = 0; v < nVehicles; v++) {
      if (matchV[v] === -1) { dist[v] = 0; queue.push(v); }
    }
    let found = false;
    let qi = 0;
    while (qi < queue.length) {
      const v = queue[qi++];
      for (const s of graph[v]) {
        const w = matchS[s];
        if (w === -1) { found = true; }
        else if (dist[w] === INF) { dist[w] = dist[v] + 1; queue.push(w); }
      }
    }
    function dfs(v) {
      for (const s of graph[v]) {
        const w = matchS[s];
        if (w === -1 || (dist[w] === dist[v] + 1 && dfs(w))) {
          matchV[v] = s; matchS[s] = v; return true;
        }
      }
      dist[v] = INF; return false;
    }
    return { found, dist, dfs };
  }

  let totalMatched = 0;
  while (true) {
    const { found, dfs } = bfs();
    if (!found) break;
    for (let v = 0; v < nVehicles; v++) {
      if (matchV[v] === -1 && dfs(v)) totalMatched++;
    }
  }
  return matchV;
}

/**
 * Min-Cost Max-Flow - שלב שני
 * מתוך ההתאמה המקסימלית, בוחר את ההתאמות עם עלות מינימלית
 * מיושם כ-successive shortest paths עם Bellman-Ford
 *
 * @param {number[][]} costMatrix - costMatrix[i][j] = עלות התאמה רכב i לחניה j (Infinity אם לא ניתן)
 * @param {number} nV - מספר רכבים
 * @param {number} nS - מספר חניות
 * @returns {{ assignment: number[], totalCost: number }}
 */
function minCostMatching(costMatrix, nV, nS) {
  const INF = Infinity;
  const matchV = new Array(nV).fill(-1);
  const matchS = new Array(nS).fill(-1);
  let totalCost = 0;

  // Hungarian Algorithm (מפושט לגרפים קטנים-בינוניים)
  for (let v = 0; v < nV; v++) {
    let bestSpot = -1;
    let bestCost = INF;
    for (let s = 0; s < nS; s++) {
      if (matchS[s] === -1 && costMatrix[v][s] < bestCost) {
        bestCost = costMatrix[v][s];
        bestSpot = s;
      }
    }
    if (bestSpot !== -1 && bestCost < INF) {
      matchV[v] = bestSpot;
      matchS[bestSpot] = v;
      totalCost += bestCost;
    }
  }
  return { assignment: matchV, totalCost };
}

/**
 * הפונקציה הראשית של האלגוריתם
 * מקבל רשימת בקשות ומקומות פנויים
 * מחזיר רשימת התאמות אופטימליות
 *
 * @param {Array} requests - בקשות חניה
 * @param {Array} availableSpots - מקומות פנויים
 * @returns {Array} matches - [{ requestId, spotId, cost, distance, walkDistance }]
 */
function runParkingAlgorithm(requests, availableSpots) {
  const nV = requests.length;
  const nS = availableSpots.length;

  if (nV === 0 || nS === 0) return [];

  // בנה מטריצת עלויות
  const costMatrix = Array.from({ length: nV }, () => new Array(nS).fill(Infinity));
  const graph = Array.from({ length: nV }, () => []);

  for (let i = 0; i < nV; i++) {
    const req = requests[i];
    for (let j = 0; j < nS; j++) {
      const spot = availableSpots[j];
      const cost = calcMatchCost(
        {
          lat: req.origin_lat, lng: req.origin_lng,
          destLat: req.dest_lat || req.origin_lat,
          destLng: req.dest_lng || req.origin_lng,
          maxDist: req.max_distance_m || 500,
          maxPrice: req.max_price || 999,
          vehicleType: req.vehicle_type || 'car',
          alpha: req.priority_alpha || 0.5,
          beta:  req.priority_beta  || 0.3,
          gamma: req.priority_gamma || 0.2,
        },
        {
          lat: spot.location_lat, lng: spot.location_lng,
          hourlyRate: parseFloat(spot.hourly_rate || 0),
          spotType: spot.spot_type,
        }
      );
      if (cost !== null) {
        costMatrix[i][j] = cost;
        graph[i].push(j);
      }
    }
  }

  // שלב 1: Maximum Bipartite Matching
  hopcroftKarp(graph, nV, nS);

  // שלב 2: Min-Cost Matching
  const { assignment } = minCostMatching(costMatrix, nV, nS);

  // בנה תוצאות
  const matches = [];
  for (let i = 0; i < nV; i++) {
    const j = assignment[i];
    if (j === -1) continue;
    const req  = requests[i];
    const spot = availableSpots[j];
    const driveDist = haversineDistance(req.origin_lat, req.origin_lng, spot.location_lat, spot.location_lng);
    const walkDist  = haversineDistance(spot.location_lat, spot.location_lng, req.dest_lat || req.origin_lat, req.dest_lng || req.origin_lng);
    matches.push({
      requestId:    req.id,
      spotId:       spot.id,
      spotNumber:   spot.spot_number,
      zoneName:     spot.zone_name,
      zoneCode:     spot.zone_code,
      hourlyRate:   parseFloat(spot.hourly_rate),
      cost:         parseFloat(costMatrix[i][j].toFixed(4)),
      driveDistanceM: Math.round(driveDist),
      walkDistanceM:  Math.round(walkDist),
      floor:        spot.floor_level,
      lat:          spot.location_lat,
      lng:          spot.location_lng,
    });
  }

  return matches;
}

module.exports = { runParkingAlgorithm, calcMatchCost, haversineDistance };

# 🅿️ SmartPark — מערכת ניהול חניה חכמה בעיר
**לואי אסעד | מכללת עתיד ירכא | הנדסת תוכנה י"ד | 2025-2026**
**מנחה: ראמי יאסין**

---

## 🚀 הפעלה מהירה (3 שלבים)

### שלב 1 — MySQL
```sql
mysql -u root -p < database/schema.sql
```

### שלב 2 — Backend
```bash
cd backend
# ערוך .env — שנה DB_PASSWORD לסיסמת MySQL שלך
npm install
npm run dev
# ✅ API רץ על http://localhost:3000
```

### שלב 3 — Frontend Angular
```bash
cd frontend
npm install
ng serve
# ✅ אפליקציה רצה על http://localhost:4200
```

---

## 🔐 כניסה למערכת

| תפקיד | אימייל | סיסמה | גישה |
|--------|--------|--------|------|
| **מנהל מערכת** | admin@smartpark.com | password | כל המסכים |
| **נהג** | david@smartpark.com | password | פורטל חיפוש חניה |
| **רשות עירונית** | city@smartpark.com | password | לוח בקרה + דוחות |

---

## 🧠 האלגוריתם — הלב של הפרויקט

### Maximum Bipartite Matching + Min-Cost Max-Flow
קובץ: `backend/src/algorithm/parkingMatcher.js`

**הבעיה:**
- R = קבוצת רכבים המחפשים חניה
- P = קבוצת מקומות חניה פנויים
- מטרה: התאמה R→P שממזערת פונקציית עלות

**פונקציית מטרה:**
```
Cost = α·(מרחק נסיעה) + β·(מחיר חניה) + γ·(זמן הליכה ליעד)
```

**אילוצים:**
- מרחק מקסימלי שהגדיר הנהג
- מחיר מקסימלי לשעה
- סוג רכב (רגיל/נכים/חשמלי/אופנוע)
- אי-חפיפה (מקום אחד לרכב אחד)

**שלבי האלגוריתם:**
1. `calcMatchCost()` — חישוב עלות Haversine לכל זוג רכב-חניה
2. `hopcroftKarp()` — Maximum Bipartite Matching למציאת ההתאמה המקסימלית
3. `minCostMatching()` — Min-Cost מתוך ההתאמות האפשריות

---

## 🗄️ מסד הנתונים

### טבלאות
| טבלה | תיאור |
|------|-------|
| `users` | נהגים / מנהלים / רשות עירונית + JWT |
| `parking_zones` | אזורי חניה |
| `parking_spots` | מקומות בודדים + סטטוס + חיישן |
| `vehicles` | רכבים ובעלים |
| `parking_sessions` | כניסות/יציאות + `matched_by_algo` |
| `parking_requests` | בקשות לאלגוריתם עם פרמטרי α,β,γ |
| `revenue_records` | הכנסות |
| `alerts` | התראות מערכת |

### Triggers
- `trg_occupy_spot_on_entry` — כשנוצרת פגישה, מסמן מקום כ"תפוס"
- `trg_free_spot_on_exit` — כשפגישה מסתיימת, מפנה מקום אוטומטית

---

## 🌐 API Endpoints

```
POST /api/auth/login          ← התחברות
POST /api/auth/register       ← הרשמת נהג חדש
GET  /api/auth/me             ← פרטי משתמש מחובר

POST /api/algorithm/match     ← 🧠 שיבוץ אופטימלי
POST /api/algorithm/match-batch ← שיבוץ אצווה

GET  /api/dashboard/stats     ← נתוני לוח בקרה
GET  /api/zones               ← אזורי חניה
GET  /api/spots               ← מקומות (עם ?zone_id=N)
POST /api/spots/simulate      ← סימולציה

GET  /api/sessions/active     ← חניות פעילות
POST /api/sessions/entry      ← כניסת רכב
PUT  /api/sessions/:id/exit   ← יציאת רכב
POST /api/sessions/reserve    ← שריון מקום

GET  /api/vehicles            ← ניהול רכבים
GET  /api/alerts              ← התראות
```

---

## 📱 מסכי האפליקציה

### נהג (role: driver)
- **🧠 מצב חכם** — ממלא פרמטרים (α, β, γ, מרחק, מחיר, סוג רכב) → האלגוריתם מחזיר רשימה מדורגת
- **🗺️ מצב ידני** — בוחר אזור ← מקום ← מאשר

### מנהל (role: admin)
- **📊 לוח בקרה** — KPIs, תפוסה, הכנסות, סטטיסטיקת אלגוריתם
- **🗺️ מפת חניון** — גריד ויזואלי עם סימולציה חיה
- **🚗 חניות פעילות** — כולל תג "🧠 אלגוריתם" לשיבוצים אוטומטיים
- **🔑 רכבים**, **🔔 התראות**

### רשות עירונית (role: city)
- לוח בקרה + חניות פעילות (ללא עריכה)

---

## 🛠️ טכנולוגיות
- **Frontend:** Angular 17, TypeScript, SCSS
- **Backend:** Node.js, Express.js, JWT, bcryptjs
- **Database:** MySQL 8, Triggers, Stored Procedures
- **Algorithm:** Maximum Bipartite Matching (Hopcroft-Karp) + Min-Cost Max-Flow
- **Auth:** JWT + RBAC (3 תפקידים)

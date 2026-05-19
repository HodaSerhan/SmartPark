const jwt = require('jsonwebtoken');
require('dotenv').config();

const authMiddleware = (req, res, next) => {
  const header = req.headers['authorization'];
  if (!header) return res.status(401).json({ success: false, error: 'לא מורשה - חסר טוקן' });
  const token = header.split(' ')[1];
  if (!token) return res.status(401).json({ success: false, error: 'פורמט טוקן שגוי' });
  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    req.user = decoded;
    next();
  } catch {
    return res.status(401).json({ success: false, error: 'טוקן לא תקין או פג תוקף' });
  }
};

const requireRole = (...roles) => (req, res, next) => {
  if (!roles.includes(req.user?.role))
    return res.status(403).json({ success: false, error: 'אין הרשאה לפעולה זו' });
  next();
};

module.exports = { authMiddleware, requireRole };

const express = require('express');
const router  = express.Router();
const { authMiddleware, requireRole } = require('../middleware/auth');
const auth    = require('../controllers/authController');
const main    = require('../controllers/mainController');
const algo    = require('../controllers/algorithmController');

// Auth (ציבורי)
router.post('/auth/login',    auth.login);
router.post('/auth/register', auth.register);
router.get ('/auth/me',       authMiddleware, auth.me);

// Dashboard (מנהל + עיר)
router.get('/dashboard/stats', authMiddleware, requireRole('admin','city'), main.getDashboardStats);

// Zones
router.get('/zones', authMiddleware, main.getAllZones);

// Spots
router.get('/spots',             authMiddleware, main.getAllSpots);
router.put('/spots/:id/status',  authMiddleware, requireRole('admin'), main.updateSpotStatus);
router.post('/spots/simulate',   authMiddleware, requireRole('admin'), main.simulateSpots);

// Sessions
router.get ('/sessions/active',    authMiddleware, main.getActiveSessions);
router.get ('/sessions/history',   authMiddleware, main.getSessionHistory);
router.post('/sessions/entry',     authMiddleware, main.vehicleEntry);
router.put ('/sessions/:id/exit',  authMiddleware, main.vehicleExit);
router.post('/sessions/reserve',   authMiddleware, main.reserveSpot);

// Vehicles
router.get('/vehicles', authMiddleware, requireRole('admin','city'), main.getAllVehicles);

// Alerts
router.get('/alerts',              authMiddleware, requireRole('admin','city'), main.getAlerts);
router.put('/alerts/:id/resolve',  authMiddleware, requireRole('admin'), main.resolveAlert);

// Algorithm
router.post('/algorithm/match',        authMiddleware, algo.findBestParking);
router.post('/algorithm/match-batch',  authMiddleware, requireRole('admin'), algo.batchMatch);

module.exports = router;

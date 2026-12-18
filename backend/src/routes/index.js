const express = require('express');

const authRoutes = require('./auth.routes');
const repositoryRoutes = require('./repository.routes');
const reviewRoutes = require('./review.routes');
const dashboardRoutes = require('./dashboard.routes');
const adminRoutes = require('./admin.routes');

const router = express.Router();

router.get('/health', (req, res) => res.status(200).json({ status: 'ok', uptime: process.uptime() }));

router.use('/auth', authRoutes);
router.use('/repositories', repositoryRoutes);
router.use('/reviews', reviewRoutes);
router.use('/dashboard', dashboardRoutes);
router.use('/admin', adminRoutes);

module.exports = router;

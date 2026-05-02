const express = require('express');
const router = express.Router();
const waitlistController = require('../controller/waitlistController');
const authMiddleware = require('../middleware/authMiddleware');

router.use(authMiddleware.isLoggedIn);

router.get('/', waitlistController.getWaitlistedEvents);
router.post('/join', waitlistController.joinWaitlist);
router.post('/leave', waitlistController.leaveWaitlist);

module.exports = router;

const express = require('express');
const router = express.Router();

const bookmarkController = require('../controller/bookmarksController');
const authMiddleware = require('../middleware/authMiddleware');

router.use(authMiddleware.isLoggedIn);

router.get('/', bookmarkController.getBookmarks);
router.post('/toggle', bookmarkController.toggleBookmark);
router.post('/update', bookmarkController.updateBookmark);
router.post('/clear', bookmarkController.clearAllBookmarks);

module.exports = router;
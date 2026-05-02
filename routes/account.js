
const express = require('express');
const router = express.Router();
const accountController = require('../controller/accountController');

router.get('/', accountController.getAccountPage);
router.post('/update', accountController.updateAccount);
router.post('/delete', accountController.deleteAccount);

module.exports = router;
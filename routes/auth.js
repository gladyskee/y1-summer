const express = require('express');
const router = express.Router();
const loginNRegisterController = require('../controller/loginNRegisterController');

router.get('/login', loginNRegisterController.getLogin);
router.post('/login', loginNRegisterController.postLogin);
router.get('/logout', loginNRegisterController.getLogout);
router.get('/register', loginNRegisterController.getRegister);
router.post('/register', loginNRegisterController.postRegister);

module.exports = router;
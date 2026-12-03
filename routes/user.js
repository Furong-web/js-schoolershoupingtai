const express = require('express');
const router = express.Router();
const userController = require('../controllers/userController');
const { checkLogin, checkRole } = require('../utils/auth');
const { error, success } = require('../utils/result');

router.post('/register', userController.register);
router.post('/login', userController.login);
router.post('/logout', checkLogin, userController.logout);
router.get('/current', checkLogin, userController.getCurrentUser);
router.get('/profile', checkLogin, userController.getUserInfo);
router.put('/profile', checkLogin, userController.updateUserInfo);
router.post('/avatar', checkLogin, userController.updateAvatar);
router.get('/all', checkLogin, checkRole('admin'), userController.getAllUsers);
router.put('/role', checkLogin, checkRole('admin'), userController.updateUserRole);

module.exports = router;

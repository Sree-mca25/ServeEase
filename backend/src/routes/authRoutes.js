const express = require('express');
const config = require('../config/env');
const authService = require('../services/authService');
const { authenticate } = require('../middleware/auth');
const { validate } = require('../middleware/validate');
const { registerSchema, loginSchema, updateProfileSchema } = require('../validators');
const { getCookieOptions } = require('../utils/jwt');
const { sendSuccess } = require('../utils/helpers');
const { asyncHandler } = require('../utils/asyncHandler');

const router = express.Router();

router.post(
  '/register',
  validate(registerSchema),
  asyncHandler(async (req, res) => {
    const { user, token } = await authService.registerUser(req.body);
    res.cookie(config.cookieName, token, getCookieOptions());
    sendSuccess(res, { user, token }, 201, 'Account created successfully.');
  })
);

router.post(
  '/login',
  validate(loginSchema),
  asyncHandler(async (req, res) => {
    const { user, token } = await authService.loginUser(req.body);
    res.cookie(config.cookieName, token, getCookieOptions());
    sendSuccess(res, { user, token }, 200, 'Signed in successfully.');
  })
);

router.post('/logout', (_req, res) => {
  res.clearCookie(config.cookieName, { ...getCookieOptions(), maxAge: undefined });
  sendSuccess(res, null, 200, 'Signed out successfully.');
});

router.get(
  '/me',
  authenticate,
  asyncHandler(async (req, res) => {
    const user = await authService.getCurrentUser(req.user.id);
    sendSuccess(res, { user });
  })
);

router.patch(
  '/me',
  authenticate,
  validate(updateProfileSchema),
  asyncHandler(async (req, res) => {
    const user = await authService.updateCurrentUser(req.user.id, req.body);
    sendSuccess(res, { user }, 200, 'Profile updated successfully.');
  })
);

module.exports = router;

const express = require('express');
const providerService = require('../services/providerService');
const { authenticate, optionalAuth, authorize } = require('../middleware/auth');
const { validate } = require('../middleware/validate');
const { updateProviderProfileSchema, createAvailabilitySchema } = require('../validators');
const { sendSuccess } = require('../utils/helpers');
const { asyncHandler } = require('../utils/asyncHandler');

const router = express.Router();

// Provider authenticated routes (defined BEFORE /:id)
router.get(
  '/me/dashboard',
  authenticate,
  authorize('SERVICE_PROVIDER'),
  asyncHandler(async (req, res) => {
    const data = await providerService.getProviderDashboard(req.user);
    sendSuccess(res, data);
  })
);

router.patch(
  '/profile',
  authenticate,
  authorize('SERVICE_PROVIDER'),
  validate(updateProviderProfileSchema),
  asyncHandler(async (req, res) => {
    const profile = await providerService.updateProviderProfile(req.user, req.body);
    sendSuccess(res, profile, 200, 'Provider profile updated.');
  })
);

router.post(
  '/availability',
  authenticate,
  authorize('SERVICE_PROVIDER'),
  validate(createAvailabilitySchema),
  asyncHandler(async (req, res) => {
    const slots = await providerService.createAvailabilitySlots(req.user, req.body);
    sendSuccess(res, slots, 201, 'Availability slots saved.');
  })
);

router.delete(
  '/availability/:slotId',
  authenticate,
  authorize('SERVICE_PROVIDER'),
  asyncHandler(async (req, res) => {
    const result = await providerService.deleteAvailabilitySlot(req.user, req.params.slotId);
    sendSuccess(res, result, 200, 'Slot removed.');
  })
);

// Customer saved providers
router.get(
  '/saved',
  authenticate,
  authorize('CUSTOMER'),
  asyncHandler(async (req, res) => {
    const items = await providerService.listSavedProviders(req.user);
    sendSuccess(res, items);
  })
);

router.post(
  '/:id/save',
  authenticate,
  authorize('CUSTOMER'),
  asyncHandler(async (req, res) => {
    const result = await providerService.toggleSavedProvider(req.user, req.params.id);
    sendSuccess(res, result, 200, result.saved ? 'Provider saved.' : 'Provider removed from saved list.');
  })
);

// Public approved provider search & profile
router.get(
  '/',
  asyncHandler(async (req, res) => {
    const result = await providerService.listProviders(req.query);
    sendSuccess(res, result.items, 200, null, result.meta);
  })
);

router.get(
  '/:id',
  optionalAuth,
  asyncHandler(async (req, res) => {
    const provider = await providerService.getProviderById(req.params.id, req.user);
    sendSuccess(res, provider);
  })
);

router.get(
  '/:id/availability',
  optionalAuth,
  asyncHandler(async (req, res) => {
    const includeBooked = req.query.includeBooked === 'true';
    const slots = await providerService.getProviderAvailability(req.params.id, {
      date: req.query.date,
      includeBooked,
    });
    sendSuccess(res, slots);
  })
);

module.exports = router;

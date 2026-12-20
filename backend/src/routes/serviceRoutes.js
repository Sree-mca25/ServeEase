const express = require('express');
const catalogService = require('../services/catalogService');
const { authenticate, authorize } = require('../middleware/auth');
const { validate } = require('../middleware/validate');
const { createServiceSchema, updateServiceSchema } = require('../validators');
const { sendSuccess } = require('../utils/helpers');
const { asyncHandler } = require('../utils/asyncHandler');

const router = express.Router();

// Provider's own services
router.get(
  '/mine',
  authenticate,
  authorize('SERVICE_PROVIDER'),
  asyncHandler(async (req, res) => {
    const result = await catalogService.listServices(req.query, {
      mineProviderId: req.user.providerProfile.id,
    });
    sendSuccess(res, result.items, 200, null, result.meta);
  })
);

// Public browse/search services (approved providers & active only)
router.get(
  '/',
  asyncHandler(async (req, res) => {
    const result = await catalogService.listServices(req.query);
    sendSuccess(res, result.items, 200, null, result.meta);
  })
);

router.get(
  '/:id',
  asyncHandler(async (req, res) => {
    const service = await catalogService.getServiceById(req.params.id);
    sendSuccess(res, service);
  })
);

router.post(
  '/',
  authenticate,
  authorize('SERVICE_PROVIDER'),
  validate(createServiceSchema),
  asyncHandler(async (req, res) => {
    const service = await catalogService.createService(req.user, req.body);
    sendSuccess(res, service, 201, 'Service created successfully.');
  })
);

router.patch(
  '/:id',
  authenticate,
  authorize('SERVICE_PROVIDER', 'ADMIN'),
  validate(updateServiceSchema),
  asyncHandler(async (req, res) => {
    const service = await catalogService.updateService(req.user, req.params.id, req.body);
    sendSuccess(res, service, 200, 'Service updated successfully.');
  })
);

router.delete(
  '/:id',
  authenticate,
  authorize('SERVICE_PROVIDER', 'ADMIN'),
  asyncHandler(async (req, res) => {
    const result = await catalogService.deleteService(req.user, req.params.id);
    sendSuccess(res, result, 200, result.deactivated ? 'Service deactivated (linked to bookings).' : 'Service removed.');
  })
);

module.exports = router;

const express = require('express');
const catalogService = require('../services/catalogService');
const { authenticate, authorize } = require('../middleware/auth');
const { validate } = require('../middleware/validate');
const { createCategorySchema, updateCategorySchema } = require('../validators');
const { sendSuccess } = require('../utils/helpers');
const { asyncHandler } = require('../utils/asyncHandler');

const router = express.Router();

router.get(
  '/',
  asyncHandler(async (req, res) => {
    const includeInactive = req.query.includeInactive === 'true';
    const categories = await catalogService.listCategories({ includeInactive });
    sendSuccess(res, categories);
  })
);

router.post(
  '/',
  authenticate,
  authorize('ADMIN'),
  validate(createCategorySchema),
  asyncHandler(async (req, res) => {
    const category = await catalogService.createCategory(req.body);
    sendSuccess(res, category, 201, 'Category created successfully.');
  })
);

router.patch(
  '/:id',
  authenticate,
  authorize('ADMIN'),
  validate(updateCategorySchema),
  asyncHandler(async (req, res) => {
    const category = await catalogService.updateCategory(req.params.id, req.body);
    sendSuccess(res, category, 200, 'Category updated successfully.');
  })
);

module.exports = router;

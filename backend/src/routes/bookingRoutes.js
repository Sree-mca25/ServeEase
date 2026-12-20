const express = require('express');
const bookingService = require('../services/bookingService');
const reviewService = require('../services/reviewService');
const { authenticate, authorize } = require('../middleware/auth');
const { validate } = require('../middleware/validate');
const {
  createBookingSchema,
  rejectBookingSchema,
  cancelBookingSchema,
  updateBookingStatusSchema,
  createReviewSchema,
} = require('../validators');
const { sendSuccess } = require('../utils/helpers');
const { asyncHandler } = require('../utils/asyncHandler');

const router = express.Router();

router.use(authenticate);

// Customer dashboard stats & active booking
router.get(
  '/dashboard/customer',
  authorize('CUSTOMER'),
  asyncHandler(async (req, res) => {
    const data = await bookingService.getCustomerDashboard(req.user);
    sendSuccess(res, data);
  })
);

router.post(
  '/',
  authorize('CUSTOMER'),
  validate(createBookingSchema),
  asyncHandler(async (req, res) => {
    const booking = await bookingService.createBooking(req.user, req.body);
    sendSuccess(res, booking, 201, 'Booking requested successfully.');
  })
);

router.get(
  '/',
  asyncHandler(async (req, res) => {
    const result = await bookingService.listBookings(req.user, req.query);
    sendSuccess(res, result.items, 200, null, result.meta);
  })
);

router.get(
  '/:id',
  asyncHandler(async (req, res) => {
    const booking = await bookingService.getBookingById(req.user, req.params.id);
    sendSuccess(res, booking);
  })
);

router.patch(
  '/:id/accept',
  authorize('SERVICE_PROVIDER'),
  asyncHandler(async (req, res) => {
    const booking = await bookingService.acceptBooking(req.user, req.params.id);
    sendSuccess(res, booking, 200, 'Booking accepted successfully.');
  })
);

router.patch(
  '/:id/reject',
  authorize('SERVICE_PROVIDER'),
  validate(rejectBookingSchema),
  asyncHandler(async (req, res) => {
    const booking = await bookingService.rejectBooking(req.user, req.params.id, req.body.reason);
    sendSuccess(res, booking, 200, 'Booking rejected.');
  })
);

router.patch(
  '/:id/status',
  authorize('SERVICE_PROVIDER'),
  validate(updateBookingStatusSchema),
  asyncHandler(async (req, res) => {
    const booking = await bookingService.updateWorkStatus(req.user, req.params.id, req.body.status, req.body.note);
    sendSuccess(res, booking, 200, `Booking marked as ${req.body.status}.`);
  })
);

router.patch(
  '/:id/cancel',
  authorize('CUSTOMER'),
  validate(cancelBookingSchema),
  asyncHandler(async (req, res) => {
    const booking = await bookingService.cancelBooking(req.user, req.params.id, req.body.reason);
    sendSuccess(res, booking, 200, 'Booking cancelled.');
  })
);

router.post(
  '/:id/review',
  authorize('CUSTOMER'),
  validate(createReviewSchema),
  asyncHandler(async (req, res) => {
    const review = await reviewService.createReview(req.user, req.params.id, req.body);
    sendSuccess(res, review, 201, 'Thank you! Your review has been submitted.');
  })
);

module.exports = router;

const express = require('express');
const reviewService = require('../services/reviewService');
const notificationService = require('../services/notificationService');
const complaintService = require('../services/complaintService');
const contactService = require('../services/contactService');
const adminService = require('../services/adminService');
const { authenticate, authorize } = require('../middleware/auth');
const { validate } = require('../middleware/validate');
const {
  createComplaintSchema,
  updateComplaintSchema,
  updateProviderApprovalSchema,
  updateUserStatusSchema,
  contactSchema,
} = require('../validators');
const { sendSuccess } = require('../utils/helpers');
const { asyncHandler } = require('../utils/asyncHandler');

// --- Reviews ---
const reviewRouter = express.Router();
reviewRouter.get(
  '/featured',
  asyncHandler(async (_req, res) => {
    const items = await reviewService.listFeaturedReviews(6);
    sendSuccess(res, items);
  })
);
reviewRouter.get(
  '/mine',
  authenticate,
  asyncHandler(async (req, res) => {
    const items = await reviewService.listMyReviews(req.user);
    sendSuccess(res, items);
  })
);

// --- Notifications ---
const notificationRouter = express.Router();
notificationRouter.use(authenticate);
notificationRouter.get(
  '/',
  asyncHandler(async (req, res) => {
    const data = await notificationService.listNotifications(req.user.id, {
      unreadOnly: req.query.unreadOnly === 'true',
    });
    sendSuccess(res, data);
  })
);
notificationRouter.patch(
  '/read-all',
  asyncHandler(async (req, res) => {
    const data = await notificationService.markAllAsRead(req.user.id);
    sendSuccess(res, data, 200, 'All notifications marked as read.');
  })
);
notificationRouter.patch(
  '/:id/read',
  asyncHandler(async (req, res) => {
    const updated = await notificationService.markAsRead(req.user.id, req.params.id);
    sendSuccess(res, updated, 200, 'Notification marked as read.');
  })
);

// --- Complaints ---
const complaintRouter = express.Router();
complaintRouter.use(authenticate);
complaintRouter.post(
  '/',
  authorize('CUSTOMER', 'SERVICE_PROVIDER'),
  validate(createComplaintSchema),
  asyncHandler(async (req, res) => {
    const complaint = await complaintService.createComplaint(req.user, req.body);
    sendSuccess(res, complaint, 201, 'Complaint submitted. Our team will review it shortly.');
  })
);
complaintRouter.get(
  '/',
  asyncHandler(async (req, res) => {
    const result = await complaintService.listComplaints(req.user, req.query);
    sendSuccess(res, result.items, 200, null, result.meta);
  })
);
complaintRouter.patch(
  '/:id',
  authorize('ADMIN'),
  validate(updateComplaintSchema),
  asyncHandler(async (req, res) => {
    const updated = await complaintService.updateComplaint(req.user, req.params.id, req.body);
    sendSuccess(res, updated, 200, 'Complaint updated.');
  })
);

// --- Contact ---
const contactRouter = express.Router();
contactRouter.post(
  '/',
  validate(contactSchema),
  asyncHandler(async (req, res) => {
    const msg = await contactService.submitContactMessage(req.body);
    sendSuccess(res, msg, 201, 'Message sent! Our team will get back to you soon.');
  })
);
contactRouter.get(
  '/',
  authenticate,
  authorize('ADMIN'),
  asyncHandler(async (_req, res) => {
    const items = await contactService.listContactMessages();
    sendSuccess(res, items);
  })
);

// --- Admin ---
const adminRouter = express.Router();
adminRouter.use(authenticate, authorize('ADMIN'));
adminRouter.get(
  '/dashboard',
  asyncHandler(async (_req, res) => {
    const data = await adminService.getAdminDashboard();
    sendSuccess(res, data);
  })
);
adminRouter.get(
  '/users',
  asyncHandler(async (req, res) => {
    const result = await adminService.listUsers(req.query);
    sendSuccess(res, result.items, 200, null, result.meta);
  })
);
adminRouter.patch(
  '/users/:id',
  validate(updateUserStatusSchema),
  asyncHandler(async (req, res) => {
    const user = await adminService.updateUserActiveStatus(req.params.id, req.body.isActive);
    sendSuccess(res, user, 200, 'User status updated.');
  })
);
adminRouter.get(
  '/providers',
  asyncHandler(async (req, res) => {
    const result = await adminService.listAllProviders(req.query);
    sendSuccess(res, result.items, 200, null, result.meta);
  })
);
adminRouter.patch(
  '/providers/:id',
  validate(updateProviderApprovalSchema),
  asyncHandler(async (req, res) => {
    const updated = await adminService.updateProviderApproval(req.params.id, req.body);
    sendSuccess(res, updated, 200, `Provider status updated to ${req.body.approvalStatus}.`);
  })
);
adminRouter.get(
  '/bookings',
  asyncHandler(async (req, res) => {
    const result = await adminService.listAllBookings(req.query);
    sendSuccess(res, result.items, 200, null, result.meta);
  })
);

module.exports = {
  reviewRouter,
  notificationRouter,
  complaintRouter,
  contactRouter,
  adminRouter,
};

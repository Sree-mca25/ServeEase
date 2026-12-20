const { z } = require('zod');

const timeRegex = /^([01]\d|2[0-3]):([0-5]\d)$/;
const dateRegex = /^\d{4}-\d{2}-\d{2}$/;

// --- Auth ---
const registerSchema = z
  .object({
    name: z.string().trim().min(2, 'Full name must be at least 2 characters').max(100),
    email: z.string().trim().toLowerCase().email('Please provide a valid email address'),
    phone: z.string().trim().min(7, 'Phone number is too short').max(20).optional().or(z.literal('')),
    password: z
      .string()
      .min(8, 'Password must be at least 8 characters')
      .max(128),
    confirmPassword: z.string().optional(),
    role: z.enum(['CUSTOMER', 'SERVICE_PROVIDER'], {
      errorMap: () => ({ message: 'Account type must be Customer or Service Provider' }),
    }),
    // Optional provider onboarding fields during registration
    businessName: z.string().trim().min(2).max(120).optional(),
    bio: z.string().trim().max(1000).optional(),
    experienceYears: z.coerce.number().int().min(0).max(60).optional(),
    serviceAreas: z.array(z.string().trim().min(1)).max(15).optional(),
    primaryCategory: z.string().trim().max(80).optional(),
    startingPrice: z.coerce.number().positive().max(100000).optional(),
  })
  .refine((data) => !data.confirmPassword || data.password === data.confirmPassword, {
    message: 'Passwords do not match',
    path: ['confirmPassword'],
  });

const loginSchema = z.object({
  email: z.string().trim().toLowerCase().email('Please provide a valid email address'),
  password: z.string().min(1, 'Password is required'),
});

const updateProfileSchema = z.object({
  name: z.string().trim().min(2).max(100).optional(),
  phone: z.string().trim().min(7).max(20).optional().or(z.literal('')),
  avatarUrl: z.string().trim().url().optional().or(z.literal('')),
});

// --- Categories ---
const createCategorySchema = z.object({
  name: z.string().trim().min(2).max(60),
  description: z.string().trim().max(300).optional(),
  icon: z.string().trim().max(40).optional(),
  sortOrder: z.coerce.number().int().min(0).max(1000).optional(),
  isActive: z.boolean().optional(),
});

const updateCategorySchema = createCategorySchema.partial();

// --- Services ---
const createServiceSchema = z.object({
  categoryId: z.string().trim().min(1, 'Category is required'),
  title: z.string().trim().min(3, 'Service title must be at least 3 characters').max(120),
  description: z.string().trim().max(1000).optional(),
  price: z.coerce.number().positive('Price must be greater than zero').max(500000),
  durationMinutes: z.coerce.number().int().min(15).max(720).default(60),
  serviceArea: z.string().trim().max(100).optional(),
  imageUrl: z.string().trim().url('Image URL must be valid').optional().or(z.literal('')),
  isActive: z.boolean().optional(),
});

const updateServiceSchema = createServiceSchema.partial();

// --- Provider Profile & Availability ---
const updateProviderProfileSchema = z.object({
  businessName: z.string().trim().min(2).max(120).optional(),
  bio: z.string().trim().max(1500).optional(),
  experienceYears: z.coerce.number().int().min(0).max(60).optional(),
  serviceAreas: z.array(z.string().trim().min(2).max(80)).min(1).max(20).optional(),
  primaryCategory: z.string().trim().max(80).optional(),
  startingPrice: z.coerce.number().positive().max(500000).optional(),
});

const createAvailabilitySchema = z.object({
  slotDate: z.string().regex(dateRegex, 'Date must be in YYYY-MM-DD format'),
  slots: z
    .array(
      z
        .object({
          startTime: z.string().regex(timeRegex, 'Start time must be HH:MM'),
          endTime: z.string().regex(timeRegex, 'End time must be HH:MM'),
        })
        .refine((s) => s.startTime < s.endTime, {
          message: 'End time must be after start time',
        })
    )
    .min(1, 'Provide at least one time slot')
    .max(20),
});

// --- Bookings ---
const createBookingSchema = z.object({
  serviceId: z.string().trim().min(1, 'Service is required'),
  slotId: z.string().trim().min(1, 'Appointment slot is required'),
  address: z.string().trim().min(8, 'Please enter a complete service address').max(400),
  notes: z.string().trim().max(800).optional().or(z.literal('')),
});

const rejectBookingSchema = z.object({
  reason: z.string().trim().max(400).optional(),
});

const cancelBookingSchema = z.object({
  reason: z.string().trim().max(400).optional(),
});

const updateBookingStatusSchema = z.object({
  status: z.enum(['IN_PROGRESS', 'COMPLETED'], {
    errorMap: () => ({ message: 'Status must be IN_PROGRESS or COMPLETED' }),
  }),
  note: z.string().trim().max(400).optional(),
});

// --- Reviews ---
const createReviewSchema = z.object({
  rating: z.coerce.number().int().min(1, 'Rating must be between 1 and 5').max(5, 'Rating must be between 1 and 5'),
  comment: z.string().trim().max(1000).optional().or(z.literal('')),
});

// --- Complaints ---
const createComplaintSchema = z.object({
  bookingId: z.string().trim().optional().or(z.literal('')),
  subject: z.string().trim().min(4, 'Subject is required').max(150),
  details: z.string().trim().min(10, 'Please describe the issue in at least 10 characters').max(2000),
});

const updateComplaintSchema = z.object({
  status: z.enum(['OPEN', 'IN_REVIEW', 'RESOLVED', 'DISMISSED']),
  resolutionNote: z.string().trim().max(1000).optional(),
});

// --- Admin ---
const updateProviderApprovalSchema = z.object({
  approvalStatus: z.enum(['APPROVED', 'REJECTED', 'PENDING']),
  rejectionReason: z.string().trim().max(500).optional(),
});

const updateUserStatusSchema = z.object({
  isActive: z.boolean(),
});

// --- Contact ---
const contactSchema = z.object({
  name: z.string().trim().min(2, 'Please enter your name').max(100),
  email: z.string().trim().toLowerCase().email('Please provide a valid email address'),
  topic: z.enum(['BOOKING', 'ACCOUNT', 'JOIN_PRO', 'A booking', 'My account', 'Joining as a pro']),
  message: z.string().trim().min(10, 'Message must be at least 10 characters').max(2000),
});

module.exports = {
  registerSchema,
  loginSchema,
  updateProfileSchema,
  createCategorySchema,
  updateCategorySchema,
  createServiceSchema,
  updateServiceSchema,
  updateProviderProfileSchema,
  createAvailabilitySchema,
  createBookingSchema,
  rejectBookingSchema,
  cancelBookingSchema,
  updateBookingStatusSchema,
  createReviewSchema,
  createComplaintSchema,
  updateComplaintSchema,
  updateProviderApprovalSchema,
  updateUserStatusSchema,
  contactSchema,
};

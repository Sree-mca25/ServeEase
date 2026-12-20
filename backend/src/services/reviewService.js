const { prisma } = require('../config/prisma');
const { NotFoundError, ForbiddenError, BadRequestError, ConflictError } = require('../utils/errors');

async function createReview(customer, bookingId, data) {
  const booking = await prisma.booking.findUnique({
    where: { id: bookingId },
    include: { provider: true, service: true, review: true },
  });

  if (!booking) throw new NotFoundError('Booking not found.');
  if (booking.customerId !== customer.id) {
    throw new ForbiddenError('Only the customer who booked this service can submit a review.');
  }
  if (booking.status !== 'COMPLETED') {
    throw new BadRequestError('Only completed bookings can be reviewed.');
  }
  if (booking.review) {
    throw new ConflictError('A review has already been submitted for this booking.', 'REVIEW_EXISTS');
  }

  const review = await prisma.$transaction(async (tx) => {
    const created = await tx.review.create({
      data: {
        bookingId: booking.id,
        customerId: customer.id,
        providerId: booking.providerId,
        rating: data.rating,
        comment: data.comment || null,
      },
      include: {
        customer: { select: { id: true, name: true } },
        booking: { select: { id: true, bookingCode: true, service: { select: { title: true } } } },
      },
    });

    await tx.notification.create({
      data: {
        userId: booking.provider.userId,
        bookingId: booking.id,
        type: 'NEW_REVIEW',
        title: 'New customer review',
        message: `${customer.name} rated ${booking.service.title} ${data.rating}/5 stars.`,
        link: '/provider/reviews',
      },
    });

    return created;
  });

  return review;
}

async function listMyReviews(user) {
  if (user.role === 'CUSTOMER') {
    return prisma.review.findMany({
      where: { customerId: user.id },
      orderBy: { createdAt: 'desc' },
      include: {
        provider: { select: { id: true, businessName: true } },
        booking: { select: { id: true, bookingCode: true, scheduledDate: true, service: { select: { title: true } } } },
      },
    });
  }
  if (user.role === 'SERVICE_PROVIDER') {
    const profile = user.providerProfile || (await prisma.providerProfile.findUnique({ where: { userId: user.id } }));
    if (!profile) return [];
    return prisma.review.findMany({
      where: { providerId: profile.id },
      orderBy: { createdAt: 'desc' },
      include: {
        customer: { select: { id: true, name: true } },
        booking: { select: { id: true, bookingCode: true, scheduledDate: true, service: { select: { title: true } } } },
      },
    });
  }
  return prisma.review.findMany({
    orderBy: { createdAt: 'desc' },
    take: 50,
    include: {
      customer: { select: { id: true, name: true } },
      provider: { select: { id: true, businessName: true } },
      booking: { select: { id: true, bookingCode: true, service: { select: { title: true } } } },
    },
  });
}

async function listFeaturedReviews(limit = 6) {
  return prisma.review.findMany({
    where: { rating: { gte: 4 }, comment: { not: null } },
    orderBy: { createdAt: 'desc' },
    take: limit,
    include: {
      customer: { select: { name: true } },
      provider: { select: { businessName: true, primaryCategory: true } },
      booking: { select: { service: { select: { title: true } } } },
    },
  });
}

module.exports = { createReview, listMyReviews, listFeaturedReviews };

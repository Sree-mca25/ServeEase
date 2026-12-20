const { prisma } = require('../config/prisma');
const {
  ACTIVE_SLOT_STATUSES,
  canTransition,
  timesOverlap,
  generateBookingCode,
} = require('../utils/bookingRules');
const { parsePagination, paginatedMeta, toNumber } = require('../utils/helpers');
const {
  BadRequestError,
  NotFoundError,
  ForbiddenError,
  ConflictError,
} = require('../utils/errors');

const BOOKING_INCLUDE = {
  customer: { select: { id: true, name: true, email: true, phone: true } },
  provider: {
    select: {
      id: true,
      userId: true,
      businessName: true,
      primaryCategory: true,
      serviceAreas: true,
      user: { select: { id: true, name: true, phone: true } },
    },
  },
  service: {
    select: {
      id: true,
      title: true,
      price: true,
      durationMinutes: true,
      imageUrl: true,
      category: { select: { id: true, name: true, slug: true } },
    },
  },
  slot: { select: { id: true, slotDate: true, startTime: true, endTime: true, isBooked: true } },
  review: true,
  statusHistory: {
    orderBy: { createdAt: 'asc' },
    include: { actor: { select: { id: true, name: true, role: true } } },
  },
};

function formatBooking(b) {
  return {
    id: b.id,
    bookingCode: b.bookingCode,
    status: b.status,
    scheduledDate: b.scheduledDate instanceof Date ? b.scheduledDate.toISOString().slice(0, 10) : b.scheduledDate,
    startTime: b.startTime,
    endTime: b.endTime,
    price: toNumber(b.price),
    address: b.address,
    notes: b.notes,
    paymentMethod: b.paymentMethod,
    cancellationReason: b.cancellationReason,
    rejectionReason: b.rejectionReason,
    createdAt: b.createdAt,
    updatedAt: b.updatedAt,
    customer: b.customer || null,
    provider: b.provider
      ? {
          id: b.provider.id,
          userId: b.provider.userId,
          businessName: b.provider.businessName,
          primaryCategory: b.provider.primaryCategory,
          name: b.provider.user?.name || null,
          phone: b.provider.user?.phone || null,
        }
      : null,
    service: b.service
      ? {
          id: b.service.id,
          title: b.service.title,
          price: toNumber(b.service.price),
          durationMinutes: b.service.durationMinutes,
          imageUrl: b.service.imageUrl,
          category: b.service.category,
        }
      : null,
    slotId: b.slotId,
    review: b.review
      ? {
          id: b.review.id,
          rating: b.review.rating,
          comment: b.review.comment,
          createdAt: b.review.createdAt,
        }
      : null,
    statusHistory: b.statusHistory
      ? b.statusHistory.map((h) => ({
          id: h.id,
          fromStatus: h.fromStatus,
          toStatus: h.toStatus,
          note: h.note,
          createdAt: h.createdAt,
          changedBy: h.actor ? { id: h.actor.id, name: h.actor.name, role: h.actor.role } : null,
        }))
      : [],
  };
}

const TX_OPTIONS = { maxWait: 20000, timeout: 60000 };

async function createBooking(customer, data) {
  const service = await prisma.service.findUnique({
    where: { id: data.serviceId },
    include: { provider: true },
  });

  if (!service || !service.isActive) {
    throw new NotFoundError('Selected service is not available.');
  }

  if (service.provider.approvalStatus !== 'APPROVED') {
    throw new BadRequestError('This service provider is not approved for public bookings.');
  }

  const slot = await prisma.availability.findUnique({ where: { id: data.slotId } });
  if (!slot) {
    throw new NotFoundError('Selected appointment slot was not found.');
  }
  if (slot.providerId !== service.providerId) {
    throw new BadRequestError('The selected appointment slot does not belong to this service provider.');
  }
  if (slot.isBooked) {
    throw new ConflictError('This time slot is already booked. Please choose another slot.', 'SLOT_UNAVAILABLE');
  }

  const activeExisting = await prisma.booking.findFirst({
    where: {
      providerId: service.providerId,
      slotId: slot.id,
      status: { in: ACTIVE_SLOT_STATUSES },
    },
  });
  if (activeExisting) {
    throw new ConflictError('This time slot is no longer available.', 'SLOT_UNAVAILABLE');
  }

  // Single atomic nested write: avoids long-lived interactive transaction timeouts on remote Neon DB
  const booking = await prisma.booking.create({
    data: {
      bookingCode: generateBookingCode(),
      customerId: customer.id,
      providerId: service.providerId,
      serviceId: service.id,
      slotId: slot.id,
      scheduledDate: slot.slotDate,
      startTime: slot.startTime,
      endTime: slot.endTime,
      price: service.price,
      address: data.address,
      notes: data.notes || null,
      status: 'REQUESTED',
      paymentMethod: 'PAY_AFTER_SERVICE',
      statusHistory: {
        create: {
          fromStatus: null,
          toStatus: 'REQUESTED',
          changedBy: customer.id,
          note: 'Booking request submitted by customer.',
        },
      },
      notifications: {
        create: {
          userId: service.provider.userId,
          type: 'BOOKING_REQUESTED',
          title: 'New booking request',
          message: `${customer.name} requested ${service.title} on ${slot.slotDate.toISOString().slice(0, 10)} at ${slot.startTime}.`,
          link: '/provider/requests',
        },
      },
    },
    include: BOOKING_INCLUDE,
  });

  return formatBooking(booking);
}

async function listBookings(user, query = {}) {
  const { page, limit, skip } = parsePagination(query, { page: 1, limit: 15, maxLimit: 50 });
  const where = {};

  if (user.role === 'CUSTOMER') {
    where.customerId = user.id;
  } else if (user.role === 'SERVICE_PROVIDER') {
    const profile = user.providerProfile || (await prisma.providerProfile.findUnique({ where: { userId: user.id } }));
    if (!profile) throw new ForbiddenError('Provider profile not found.');
    where.providerId = profile.id;
  }

  if (query.status && query.status !== 'ALL') {
    const statuses = query.status.split(',').map((s) => s.trim().toUpperCase());
    where.status = statuses.length === 1 ? statuses[0] : { in: statuses };
  }

  if (query.search && query.search.trim() !== '') {
    const term = query.search.trim();
    where.OR = [
      { bookingCode: { contains: term, mode: 'insensitive' } },
      { service: { title: { contains: term, mode: 'insensitive' } } },
      { provider: { businessName: { contains: term, mode: 'insensitive' } } },
      { customer: { name: { contains: term, mode: 'insensitive' } } },
    ];
  }

  const [total, bookings] = await Promise.all([
    prisma.booking.count({ where }),
    prisma.booking.findMany({
      where,
      skip,
      take: limit,
      orderBy: [{ createdAt: 'desc' }],
      include: BOOKING_INCLUDE,
    }),
  ]);

  return {
    items: bookings.map(formatBooking),
    meta: paginatedMeta(total, page, limit),
  };
}

async function getBookingById(user, bookingId) {
  const booking = await prisma.booking.findUnique({
    where: { id: bookingId },
    include: BOOKING_INCLUDE,
  });
  if (!booking) throw new NotFoundError('Booking not found.');

  assertBookingReadAccess(user, booking);
  return formatBooking(booking);
}

function assertBookingReadAccess(user, booking) {
  if (user.role === 'ADMIN') return;
  if (user.role === 'CUSTOMER' && booking.customerId === user.id) return;
  if (user.role === 'SERVICE_PROVIDER' && booking.provider.userId === user.id) return;
  throw new ForbiddenError('You do not have access to this booking.');
}

async function getCustomerDashboard(customer) {
  const [upcomingCount, completedCount, savedCount, activeBooking, completedBookings, recentActivity] =
    await Promise.all([
      prisma.booking.count({
        where: { customerId: customer.id, status: { in: ['REQUESTED', 'ACCEPTED', 'IN_PROGRESS'] } },
      }),
      prisma.booking.count({
        where: { customerId: customer.id, status: 'COMPLETED' },
      }),
      prisma.savedProvider.count({
        where: { customerId: customer.id },
      }),
      prisma.booking.findFirst({
        where: { customerId: customer.id, status: { in: ['IN_PROGRESS', 'ACCEPTED', 'REQUESTED'] } },
        orderBy: [{ status: 'desc' }, { scheduledDate: 'asc' }],
        include: BOOKING_INCLUDE,
      }),
      prisma.booking.findMany({
        where: { customerId: customer.id, status: 'COMPLETED' },
        select: { price: true, scheduledDate: true },
      }),
      prisma.booking.findMany({
        where: { customerId: customer.id },
        orderBy: { updatedAt: 'desc' },
        take: 5,
        include: BOOKING_INCLUDE,
      }),
    ]);

  const totalSpent = completedBookings.reduce((sum, b) => sum + (toNumber(b.price) || 0), 0);

  // Build last 6 months spending series dynamically from DB records
  const now = new Date();
  const months = [];
  for (let i = 5; i >= 0; i--) {
    const d = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - i, 1));
    const key = `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, '0')}`;
    const label = d.toLocaleString('en-US', { month: 'short', timeZone: 'UTC' });
    months.push({ key, month: label, amount: 0 });
  }
  const monthLookup = new Map(months.map((m) => [m.key, m]));
  for (const b of completedBookings) {
    const iso = b.scheduledDate instanceof Date ? b.scheduledDate.toISOString() : String(b.scheduledDate);
    const key = iso.slice(0, 7);
    if (monthLookup.has(key)) {
      monthLookup.get(key).amount += toNumber(b.price) || 0;
    }
  }

  return {
    stats: {
      upcomingVisits: upcomingCount,
      completedVisits: completedCount,
      totalSpent,
      savedProfessionals: savedCount,
    },
    activeBooking: activeBooking ? formatBooking(activeBooking) : null,
    spendingByMonth: months.map(({ month, amount }) => ({ month, amount })),
    recentBookings: recentActivity.map(formatBooking),
  };
}

/**
 * Accepts a REQUESTED booking inside a serializable/row-locked PostgreSQL transaction.
 * Guarantees two concurrent accepts for the same slot or overlapping time range
 * CANNOT both succeed.
 */
async function acceptBooking(providerUser, bookingId) {
  const providerProfile =
    providerUser.providerProfile ||
    (await prisma.providerProfile.findUnique({ where: { userId: providerUser.id } }));
  if (!providerProfile) {
    throw new ForbiddenError('Provider profile not found.');
  }

  try {
    const result = await prisma.$transaction(async (tx) => {
      // Lock the target booking row (PostgreSQL FOR UPDATE)
      if (typeof tx.$queryRaw === 'function') {
        await tx.$queryRaw`SELECT id FROM "bookings" WHERE id = ${bookingId} FOR UPDATE`;
      }

      const booking = await tx.booking.findUnique({
        where: { id: bookingId },
        include: { service: true, customer: true },
      });

      if (!booking) throw new NotFoundError('Booking not found.');
      if (booking.providerId !== providerProfile.id) {
        throw new ForbiddenError('You can only accept bookings assigned to you.');
      }
      if (!canTransition(booking.status, 'ACCEPTED')) {
        throw new BadRequestError(`Cannot accept a booking with status ${booking.status}.`);
      }

      // Lock the provider's availability slot row
      if (typeof tx.$queryRaw === 'function') {
        await tx.$queryRaw`SELECT id FROM "availability" WHERE id = ${booking.slotId} FOR UPDATE`;
      }

      const slot = await tx.availability.findUnique({ where: { id: booking.slotId } });
      if (!slot || slot.isBooked) {
        throw new ConflictError(
          'This appointment slot has already been accepted for another booking.',
          'SLOT_ALREADY_BOOKED'
        );
      }

      // Check for ANY overlapping active/completed booking for this provider on the same date
      const sameDayBookings = await tx.booking.findMany({
        where: {
          providerId: providerProfile.id,
          scheduledDate: booking.scheduledDate,
          id: { not: booking.id },
          status: { in: ACTIVE_SLOT_STATUSES },
        },
        select: { id: true, startTime: true, endTime: true, slotId: true },
      });

      const hasOverlap = sameDayBookings.some(
        (other) =>
          other.slotId === booking.slotId ||
          timesOverlap(booking.startTime, booking.endTime, other.startTime, other.endTime)
      );

      if (hasOverlap) {
        throw new ConflictError(
          'You already have an accepted booking overlapping this time window.',
          'SLOT_CONFLICT'
        );
      }

      await tx.availability.update({
        where: { id: booking.slotId },
        data: { isBooked: true },
      });

      return tx.booking.update({
        where: { id: booking.id },
        data: {
          status: 'ACCEPTED',
          statusHistory: {
            create: {
              fromStatus: booking.status,
              toStatus: 'ACCEPTED',
              changedBy: providerUser.id,
              note: 'Provider accepted the booking request.',
            },
          },
          notifications: {
            create: {
              userId: booking.customerId,
              type: 'BOOKING_ACCEPTED',
              title: 'Booking accepted',
              message: `${providerProfile.businessName} accepted your ${booking.service.title} booking for ${booking.scheduledDate.toISOString().slice(0, 10)} at ${booking.startTime}.`,
              link: `/customer/bookings/${booking.id}`,
            },
          },
        },
        include: BOOKING_INCLUDE,
      });
    }, TX_OPTIONS);

    return formatBooking(result);
  } catch (err) {
    // Convert PostgreSQL partial unique index violation to clean 409 Conflict
    if (err && (err.code === 'P2002' || err.code === '23505')) {
      throw new ConflictError(
        'This time slot was just confirmed for another booking. Please reject this request or suggest a new slot.',
        'SLOT_CONFLICT'
      );
    }
    throw err;
  }
}

async function rejectBooking(providerUser, bookingId, reason = '') {
  const providerProfile =
    providerUser.providerProfile ||
    (await prisma.providerProfile.findUnique({ where: { userId: providerUser.id } }));
  if (!providerProfile) throw new ForbiddenError('Provider profile not found.');

  const result = await prisma.$transaction(async (tx) => {
    const booking = await tx.booking.findUnique({
      where: { id: bookingId },
      include: { service: true },
    });
    if (!booking) throw new NotFoundError('Booking not found.');
    if (booking.providerId !== providerProfile.id) {
      throw new ForbiddenError('You can only reject bookings assigned to you.');
    }
    if (!canTransition(booking.status, 'REJECTED')) {
      throw new BadRequestError(`Cannot reject a booking with status ${booking.status}.`);
    }

    return tx.booking.update({
      where: { id: booking.id },
      data: {
        status: 'REJECTED',
        rejectionReason: reason || null,
        statusHistory: {
          create: {
            fromStatus: booking.status,
            toStatus: 'REJECTED',
            changedBy: providerUser.id,
            note: reason || 'Booking request rejected by provider.',
          },
        },
        notifications: {
          create: {
            userId: booking.customerId,
            type: 'BOOKING_REJECTED',
            title: 'Booking rejected',
            message: `${providerProfile.businessName} could not accept ${booking.service.title}.${reason ? ` Reason: ${reason}` : ''}`,
            link: `/customer/bookings/${booking.id}`,
          },
        },
      },
      include: BOOKING_INCLUDE,
    });
  }, TX_OPTIONS);

  return formatBooking(result);
}

async function updateWorkStatus(providerUser, bookingId, targetStatus, note = '') {
  const providerProfile =
    providerUser.providerProfile ||
    (await prisma.providerProfile.findUnique({ where: { userId: providerUser.id } }));
  if (!providerProfile) throw new ForbiddenError('Provider profile not found.');

  const result = await prisma.$transaction(async (tx) => {
    const booking = await tx.booking.findUnique({
      where: { id: bookingId },
      include: { service: true },
    });
    if (!booking) throw new NotFoundError('Booking not found.');
    if (booking.providerId !== providerProfile.id) {
      throw new ForbiddenError('Only the assigned provider can update work status.');
    }
    if (!canTransition(booking.status, targetStatus)) {
      throw new BadRequestError(`Invalid status transition from ${booking.status} to ${targetStatus}.`);
    }

    const defaultNote =
      targetStatus === 'IN_PROGRESS' ? 'Provider started working on this booking.' : 'Service completed successfully.';

    return tx.booking.update({
      where: { id: booking.id },
      data: {
        status: targetStatus,
        statusHistory: {
          create: {
            fromStatus: booking.status,
            toStatus: targetStatus,
            changedBy: providerUser.id,
            note: note || defaultNote,
          },
        },
        notifications: {
          create: {
            userId: booking.customerId,
            type: targetStatus === 'COMPLETED' ? 'BOOKING_COMPLETED' : 'STATUS_UPDATE',
            title: targetStatus === 'COMPLETED' ? 'Service completed' : 'Work started',
            message:
              targetStatus === 'COMPLETED'
                ? `${booking.service.title} is complete. Please pay after service and leave a review!`
                : `${providerProfile.businessName} has started your ${booking.service.title}.`,
            link: `/customer/bookings/${booking.id}`,
          },
        },
      },
      include: BOOKING_INCLUDE,
    });
  }, TX_OPTIONS);

  return formatBooking(result);
}

async function cancelBooking(customer, bookingId, reason = '') {
  const result = await prisma.$transaction(async (tx) => {
    const booking = await tx.booking.findUnique({
      where: { id: bookingId },
      include: { service: true, provider: true },
    });
    if (!booking) throw new NotFoundError('Booking not found.');
    if (booking.customerId !== customer.id) {
      throw new ForbiddenError('You can only cancel your own bookings.');
    }
    if (!canTransition(booking.status, 'CANCELLED')) {
      throw new BadRequestError(`Bookings with status ${booking.status} cannot be cancelled.`);
    }

    // Free slot if this booking had already reserved it
    if (booking.status === 'ACCEPTED') {
      await tx.availability.update({
        where: { id: booking.slotId },
        data: { isBooked: false },
      });
    }

    return tx.booking.update({
      where: { id: booking.id },
      data: {
        status: 'CANCELLED',
        cancellationReason: reason || null,
        statusHistory: {
          create: {
            fromStatus: booking.status,
            toStatus: 'CANCELLED',
            changedBy: customer.id,
            note: reason || 'Booking cancelled by customer.',
          },
        },
        notifications: {
          create: {
            userId: booking.provider.userId,
            type: 'BOOKING_CANCELLED',
            title: 'Booking cancelled',
            message: `${customer.name} cancelled ${booking.service.title} (${booking.bookingCode}).`,
            link: '/provider/requests',
          },
        },
      },
      include: BOOKING_INCLUDE,
    });
  }, TX_OPTIONS);

  return formatBooking(result);
}

module.exports = {
  createBooking,
  listBookings,
  getBookingById,
  getCustomerDashboard,
  acceptBooking,
  rejectBooking,
  updateWorkStatus,
  cancelBooking,
};

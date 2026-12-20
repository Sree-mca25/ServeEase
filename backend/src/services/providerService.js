const { prisma } = require('../config/prisma');
const { parsePagination, paginatedMeta, toNumber } = require('../utils/helpers');
const { NotFoundError, BadRequestError, ForbiddenError } = require('../utils/errors');
const { getProviderRatingsMap } = require('./catalogService');

async function listProviders(query = {}) {
  const { page, limit, skip } = parsePagination(query, { page: 1, limit: 12, maxLimit: 50 });

  // Public search ONLY ever returns APPROVED providers
  const where = { approvalStatus: 'APPROVED' };

  if (query.category && query.category.toLowerCase() !== 'all') {
    const cat = query.category.trim();
    where.services = {
      some: {
        isActive: true,
        category: {
          OR: [
            { slug: { equals: cat, mode: 'insensitive' } },
            { name: { equals: cat, mode: 'insensitive' } },
            { id: cat },
          ],
        },
      },
    };
  }

  if (query.area && query.area.toLowerCase() !== 'all') {
    where.serviceAreas = { has: query.area.trim() };
  }

  if (query.maxPrice !== undefined && query.maxPrice !== '') {
    const max = Number(query.maxPrice);
    if (Number.isFinite(max)) {
      where.services = {
        ...(where.services || {}),
        some: {
          ...(where.services?.some || {}),
          isActive: true,
          price: { lte: max },
        },
      };
    }
  }

  if (query.search && query.search.trim() !== '') {
    const term = query.search.trim();
    where.OR = [
      { businessName: { contains: term, mode: 'insensitive' } },
      { bio: { contains: term, mode: 'insensitive' } },
      { primaryCategory: { contains: term, mode: 'insensitive' } },
      { user: { name: { contains: term, mode: 'insensitive' } } },
      { services: { some: { title: { contains: term, mode: 'insensitive' }, isActive: true } } },
    ];
  }

  const [total, providers] = await Promise.all([
    prisma.providerProfile.count({ where }),
    prisma.providerProfile.findMany({
      where,
      skip,
      take: limit,
      orderBy: { createdAt: 'desc' },
      include: {
        user: { select: { id: true, name: true, avatarUrl: true } },
        services: {
          where: { isActive: true },
          include: { category: { select: { id: true, name: true, slug: true } } },
        },
        _count: { select: { reviews: true, bookings: { where: { status: 'COMPLETED' } } } },
      },
    }),
  ]);

  const ratingMap = await getProviderRatingsMap(providers.map((p) => p.id));

  const items = providers.map((p) => {
    const ratingInfo = ratingMap.get(p.id) || { avg: 0, count: 0 };
    const prices = p.services.map((s) => toNumber(s.price)).filter((n) => n !== null);
    const minPrice = prices.length ? Math.min(...prices) : toNumber(p.startingPrice);
    return {
      id: p.id,
      userId: p.userId,
      name: p.user.name,
      businessName: p.businessName,
      bio: p.bio,
      experienceYears: p.experienceYears,
      serviceAreas: p.serviceAreas,
      primaryCategory: p.primaryCategory,
      approvalStatus: p.approvalStatus,
      startingPrice: minPrice,
      rating: ratingInfo.avg,
      reviewCount: ratingInfo.count,
      completedJobs: p._count.bookings,
      services: p.services.map((s) => ({
        id: s.id,
        title: s.title,
        price: toNumber(s.price),
        durationMinutes: s.durationMinutes,
        imageUrl: s.imageUrl,
        category: s.category,
      })),
    };
  });

  return { items, meta: paginatedMeta(total, page, limit) };
}

async function getProviderById(id, requestingUser = null) {
  const provider = await prisma.providerProfile.findUnique({
    where: { id },
    include: {
      user: { select: { id: true, name: true, email: true, phone: true, avatarUrl: true } },
      services: {
        where: { isActive: true },
        include: { category: true },
        orderBy: { price: 'asc' },
      },
      reviews: {
        include: { customer: { select: { id: true, name: true } } },
        orderBy: { createdAt: 'desc' },
        take: 20,
      },
      _count: { select: { bookings: { where: { status: 'COMPLETED' } }, reviews: true } },
    },
  });

  if (!provider) throw new NotFoundError('Provider not found.');

  // Non-approved providers are hidden from public/customer requests
  const isOwner = requestingUser && requestingUser.id === provider.userId;
  const isAdmin = requestingUser && requestingUser.role === 'ADMIN';
  if (provider.approvalStatus !== 'APPROVED' && !isOwner && !isAdmin) {
    throw new NotFoundError('Provider not found.');
  }

  const ratingMap = await getProviderRatingsMap([provider.id]);
  const ratingInfo = ratingMap.get(provider.id) || { avg: 0, count: 0 };

  let isSaved = false;
  if (requestingUser && requestingUser.role === 'CUSTOMER') {
    const saved = await prisma.savedProvider.findUnique({
      where: { customerId_providerId: { customerId: requestingUser.id, providerId: provider.id } },
    });
    isSaved = Boolean(saved);
  }

  return {
    id: provider.id,
    userId: provider.userId,
    name: provider.user.name,
    businessName: provider.businessName,
    bio: provider.bio,
    experienceYears: provider.experienceYears,
    serviceAreas: provider.serviceAreas,
    primaryCategory: provider.primaryCategory,
    startingPrice: toNumber(provider.startingPrice),
    approvalStatus: provider.approvalStatus,
    rating: ratingInfo.avg,
    reviewCount: ratingInfo.count,
    completedJobs: provider._count.bookings,
    isSaved,
    services: provider.services.map((s) => ({
      id: s.id,
      title: s.title,
      description: s.description,
      price: toNumber(s.price),
      durationMinutes: s.durationMinutes,
      serviceArea: s.serviceArea,
      imageUrl: s.imageUrl,
      category: { id: s.category.id, name: s.category.name, slug: s.category.slug },
    })),
    reviews: provider.reviews.map((r) => ({
      id: r.id,
      rating: r.rating,
      comment: r.comment,
      createdAt: r.createdAt,
      customerName: r.customer.name,
    })),
  };
}

async function getProviderAvailability(providerId, { date, includeBooked = false } = {}) {
  const provider = await prisma.providerProfile.findUnique({ where: { id: providerId } });
  if (!provider) throw new NotFoundError('Provider not found.');

  const where = { providerId };
  if (date) {
    const parsed = new Date(`${date}T00:00:00.000Z`);
    if (Number.isNaN(parsed.getTime())) {
      throw new BadRequestError('Invalid date format. Use YYYY-MM-DD.');
    }
    where.slotDate = parsed;
  } else {
    const today = new Date();
    today.setUTCHours(0, 0, 0, 0);
    where.slotDate = { gte: today };
  }

  if (!includeBooked) {
    where.isBooked = false;
  }

  const slots = await prisma.availability.findMany({
    where,
    orderBy: [{ slotDate: 'asc' }, { startTime: 'asc' }],
  });

  return slots.map((s) => ({
    id: s.id,
    providerId: s.providerId,
    slotDate: s.slotDate.toISOString().slice(0, 10),
    startTime: s.startTime,
    endTime: s.endTime,
    isBooked: s.isBooked,
  }));
}

async function updateProviderProfile(user, data) {
  const existing = await prisma.providerProfile.findUnique({ where: { userId: user.id } });
  if (!existing) throw new ForbiddenError('No provider profile associated with this account.');

  const updated = await prisma.providerProfile.update({
    where: { id: existing.id },
    data: {
      ...(data.businessName !== undefined ? { businessName: data.businessName } : {}),
      ...(data.bio !== undefined ? { bio: data.bio } : {}),
      ...(data.experienceYears !== undefined ? { experienceYears: data.experienceYears } : {}),
      ...(data.serviceAreas !== undefined ? { serviceAreas: data.serviceAreas } : {}),
      ...(data.primaryCategory !== undefined ? { primaryCategory: data.primaryCategory } : {}),
      ...(data.startingPrice !== undefined ? { startingPrice: data.startingPrice } : {}),
    },
  });

  return { ...updated, startingPrice: toNumber(updated.startingPrice) };
}

async function createAvailabilitySlots(user, { slotDate, slots }) {
  const providerProfile = await prisma.providerProfile.findUnique({ where: { userId: user.id } });
  if (!providerProfile) throw new ForbiddenError('No provider profile associated with this account.');

  const dateObj = new Date(`${slotDate}T00:00:00.000Z`);
  if (Number.isNaN(dateObj.getTime())) throw new BadRequestError('Invalid date format.');

  const created = [];
  for (const s of slots) {
    const slot = await prisma.availability.upsert({
      where: {
        providerId_slotDate_startTime_endTime: {
          providerId: providerProfile.id,
          slotDate: dateObj,
          startTime: s.startTime,
          endTime: s.endTime,
        },
      },
      update: {},
      create: {
        providerId: providerProfile.id,
        slotDate: dateObj,
        startTime: s.startTime,
        endTime: s.endTime,
        isBooked: false,
      },
    });
    created.push({
      id: slot.id,
      slotDate: slot.slotDate.toISOString().slice(0, 10),
      startTime: slot.startTime,
      endTime: slot.endTime,
      isBooked: slot.isBooked,
    });
  }
  return created;
}

async function deleteAvailabilitySlot(user, slotId) {
  const providerProfile = await prisma.providerProfile.findUnique({ where: { userId: user.id } });
  if (!providerProfile) throw new ForbiddenError('No provider profile associated with this account.');

  const slot = await prisma.availability.findUnique({ where: { id: slotId } });
  if (!slot) throw new NotFoundError('Slot not found.');
  if (slot.providerId !== providerProfile.id) throw new ForbiddenError('You can only delete your own slots.');
  if (slot.isBooked) throw new BadRequestError('Cannot delete a slot that has an active booking.');

  const linkedBookings = await prisma.booking.count({ where: { slotId } });
  if (linkedBookings > 0) {
    throw new BadRequestError('Cannot delete a slot referenced by booking history.');
  }

  await prisma.availability.delete({ where: { id: slotId } });
  return { deleted: true };
}

async function toggleSavedProvider(user, providerId) {
  const provider = await prisma.providerProfile.findUnique({ where: { id: providerId } });
  if (!provider || provider.approvalStatus !== 'APPROVED') {
    throw new NotFoundError('Provider not found.');
  }
  const existing = await prisma.savedProvider.findUnique({
    where: { customerId_providerId: { customerId: user.id, providerId } },
  });
  if (existing) {
    await prisma.savedProvider.delete({ where: { id: existing.id } });
    return { saved: false };
  }
  await prisma.savedProvider.create({ data: { customerId: user.id, providerId } });
  return { saved: true };
}

async function listSavedProviders(user) {
  const rows = await prisma.savedProvider.findMany({
    where: { customerId: user.id },
    include: {
      provider: {
        include: {
          user: { select: { id: true, name: true } },
          services: { where: { isActive: true }, take: 3 },
        },
      },
    },
    orderBy: { createdAt: 'desc' },
  });
  const ratingMap = await getProviderRatingsMap(rows.map((r) => r.providerId));
  return rows.map((r) => {
    const ratingInfo = ratingMap.get(r.providerId) || { avg: 0, count: 0 };
    return {
      id: r.provider.id,
      businessName: r.provider.businessName,
      name: r.provider.user.name,
      primaryCategory: r.provider.primaryCategory,
      serviceAreas: r.provider.serviceAreas,
      startingPrice: toNumber(r.provider.startingPrice),
      rating: ratingInfo.avg,
      reviewCount: ratingInfo.count,
    };
  });
}

async function getProviderDashboard(user) {
  const providerProfile = await prisma.providerProfile.findUnique({ where: { userId: user.id } });
  if (!providerProfile) throw new ForbiddenError('No provider profile associated with this account.');

  const [requestedCount, acceptedCount, inProgressCount, completedCount, reviewAgg, recentRequests] =
    await Promise.all([
      prisma.booking.count({ where: { providerId: providerProfile.id, status: 'REQUESTED' } }),
      prisma.booking.count({ where: { providerId: providerProfile.id, status: 'ACCEPTED' } }),
      prisma.booking.count({ where: { providerId: providerProfile.id, status: 'IN_PROGRESS' } }),
      prisma.booking.count({ where: { providerId: providerProfile.id, status: 'COMPLETED' } }),
      prisma.review.aggregate({
        where: { providerId: providerProfile.id },
        _avg: { rating: true },
        _count: { _all: true },
      }),
      prisma.booking.findMany({
        where: { providerId: providerProfile.id, status: { in: ['REQUESTED', 'ACCEPTED', 'IN_PROGRESS'] } },
        orderBy: [{ scheduledDate: 'asc' }, { startTime: 'asc' }],
        take: 6,
        include: {
          service: { select: { id: true, title: true } },
          customer: { select: { id: true, name: true, phone: true } },
        },
      }),
    ]);

  return {
    providerProfile: { ...providerProfile, startingPrice: toNumber(providerProfile.startingPrice) },
    stats: {
      newRequests: requestedCount,
      acceptedBookings: acceptedCount,
      activeJobs: inProgressCount,
      completedJobs: completedCount,
      averageRating: reviewAgg._avg.rating ? Number(reviewAgg._avg.rating.toFixed(1)) : 0,
      reviewCount: reviewAgg._count._all,
    },
    upcomingBookings: recentRequests.map((b) => ({
      id: b.id,
      bookingCode: b.bookingCode,
      serviceTitle: b.service.title,
      customerName: b.customer.name,
      scheduledDate: b.scheduledDate.toISOString().slice(0, 10),
      startTime: b.startTime,
      endTime: b.endTime,
      price: toNumber(b.price),
      address: b.address,
      status: b.status,
    })),
  };
}

module.exports = {
  listProviders,
  getProviderById,
  getProviderAvailability,
  updateProviderProfile,
  createAvailabilitySlots,
  deleteAvailabilitySlot,
  toggleSavedProvider,
  listSavedProviders,
  getProviderDashboard,
};

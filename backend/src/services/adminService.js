const { prisma } = require('../config/prisma');
const { parsePagination, paginatedMeta, sanitizeUser, toNumber } = require('../utils/helpers');
const { NotFoundError } = require('../utils/errors');

async function getAdminDashboard() {
  const [
    totalCustomers,
    totalProviders,
    pendingApprovals,
    totalBookings,
    activeBookings,
    completedBookings,
    openComplaints,
    unreadMessages,
    bookingsByStatus,
    recentPendingProviders,
    recentBookings,
  ] = await Promise.all([
    prisma.user.count({ where: { role: 'CUSTOMER' } }),
    prisma.providerProfile.count(),
    prisma.providerProfile.count({ where: { approvalStatus: 'PENDING' } }),
    prisma.booking.count(),
    prisma.booking.count({ where: { status: { in: ['REQUESTED', 'ACCEPTED', 'IN_PROGRESS'] } } }),
    prisma.booking.count({ where: { status: 'COMPLETED' } }),
    prisma.complaint.count({ where: { status: { in: ['OPEN', 'IN_REVIEW'] } } }),
    prisma.contactMessage.count({ where: { status: 'NEW' } }),
    prisma.booking.groupBy({ by: ['status'], _count: { _all: true } }),
    prisma.providerProfile.findMany({
      where: { approvalStatus: 'PENDING' },
      orderBy: { createdAt: 'desc' },
      take: 5,
      include: { user: { select: { name: true, email: true, phone: true } } },
    }),
    prisma.booking.findMany({
      orderBy: { createdAt: 'desc' },
      take: 6,
      include: {
        customer: { select: { name: true } },
        provider: { select: { businessName: true } },
        service: { select: { title: true } },
      },
    }),
  ]);

  return {
    stats: {
      totalCustomers,
      totalProviders,
      pendingApprovals,
      totalBookings,
      activeBookings,
      completedBookings,
      openComplaints,
      unreadMessages,
    },
    bookingsByStatus: bookingsByStatus.map((g) => ({ status: g.status, count: g._count._all })),
    pendingProviders: recentPendingProviders.map((p) => ({
      id: p.id,
      businessName: p.businessName,
      ownerName: p.user.name,
      email: p.user.email,
      primaryCategory: p.primaryCategory,
      experienceYears: p.experienceYears,
      serviceAreas: p.serviceAreas,
      createdAt: p.createdAt,
    })),
    recentBookings: recentBookings.map((b) => ({
      id: b.id,
      bookingCode: b.bookingCode,
      serviceTitle: b.service.title,
      customerName: b.customer.name,
      providerName: b.provider.businessName,
      price: toNumber(b.price),
      status: b.status,
      scheduledDate: b.scheduledDate.toISOString().slice(0, 10),
    })),
  };
}

async function listUsers(query = {}) {
  const { page, limit, skip } = parsePagination(query, { page: 1, limit: 15, maxLimit: 50 });
  const where = {};

  if (query.role && query.role !== 'ALL') {
    where.role = query.role.toUpperCase();
  }
  if (query.search && query.search.trim() !== '') {
    const term = query.search.trim();
    where.OR = [
      { name: { contains: term, mode: 'insensitive' } },
      { email: { contains: term, mode: 'insensitive' } },
      { phone: { contains: term, mode: 'insensitive' } },
    ];
  }

  const [total, users] = await Promise.all([
    prisma.user.count({ where }),
    prisma.user.findMany({
      where,
      skip,
      take: limit,
      orderBy: { createdAt: 'desc' },
      include: {
        providerProfile: { select: { id: true, businessName: true, approvalStatus: true } },
        _count: { select: { customerBookings: true } },
      },
    }),
  ]);

  return {
    items: users.map((u) => ({
      ...sanitizeUser(u),
      bookingCount: u._count.customerBookings,
    })),
    meta: paginatedMeta(total, page, limit),
  };
}

async function updateUserActiveStatus(id, isActive) {
  const existing = await prisma.user.findUnique({ where: { id } });
  if (!existing) throw new NotFoundError('User not found.');
  const updated = await prisma.user.update({ where: { id }, data: { isActive } });
  return sanitizeUser(updated);
}

async function listAllProviders(query = {}) {
  const { page, limit, skip } = parsePagination(query, { page: 1, limit: 15, maxLimit: 50 });
  const where = {};

  if (query.status && query.status !== 'ALL') {
    where.approvalStatus = query.status.toUpperCase();
  }
  if (query.search && query.search.trim() !== '') {
    const term = query.search.trim();
    where.OR = [
      { businessName: { contains: term, mode: 'insensitive' } },
      { primaryCategory: { contains: term, mode: 'insensitive' } },
      { user: { name: { contains: term, mode: 'insensitive' } } },
      { user: { email: { contains: term, mode: 'insensitive' } } },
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
        user: { select: { id: true, name: true, email: true, phone: true, isActive: true } },
        _count: { select: { services: true, bookings: true, reviews: true } },
      },
    }),
  ]);

  return {
    items: providers.map((p) => ({
      ...p,
      startingPrice: toNumber(p.startingPrice),
      serviceCount: p._count.services,
      bookingCount: p._count.bookings,
      reviewCount: p._count.reviews,
    })),
    meta: paginatedMeta(total, page, limit),
  };
}

async function updateProviderApproval(providerId, { approvalStatus, rejectionReason }) {
  const existing = await prisma.providerProfile.findUnique({
    where: { id: providerId },
    include: { user: true },
  });
  if (!existing) throw new NotFoundError('Provider profile not found.');

  return prisma.$transaction(async (tx) => {
    const updated = await tx.providerProfile.update({
      where: { id: providerId },
      data: {
        approvalStatus,
        rejectionReason: approvalStatus === 'REJECTED' ? rejectionReason || 'Application did not meet verification requirements.' : null,
        approvedAt: approvalStatus === 'APPROVED' ? new Date() : null,
      },
      include: { user: { select: { id: true, name: true, email: true } } },
    });

    await tx.notification.create({
      data: {
        userId: existing.userId,
        type: approvalStatus === 'APPROVED' ? 'PROVIDER_APPROVED' : 'PROVIDER_REJECTED',
        title: approvalStatus === 'APPROVED' ? 'Provider profile approved' : 'Provider application update',
        message:
          approvalStatus === 'APPROVED'
            ? `Congratulations! ${existing.businessName} is now live and discoverable on ServeEase.`
            : `Your application status was updated to ${approvalStatus}.${rejectionReason ? ` Reason: ${rejectionReason}` : ''}`,
        link: '/provider',
      },
    });

    return { ...updated, startingPrice: toNumber(updated.startingPrice) };
  });
}

async function listAllBookings(query = {}) {
  const { page, limit, skip } = parsePagination(query, { page: 1, limit: 15, maxLimit: 50 });
  const where = {};

  if (query.status && query.status !== 'ALL') {
    where.status = query.status.toUpperCase();
  }
  if (query.search && query.search.trim() !== '') {
    const term = query.search.trim();
    where.OR = [
      { bookingCode: { contains: term, mode: 'insensitive' } },
      { customer: { name: { contains: term, mode: 'insensitive' } } },
      { provider: { businessName: { contains: term, mode: 'insensitive' } } },
      { service: { title: { contains: term, mode: 'insensitive' } } },
    ];
  }

  const [total, bookings] = await Promise.all([
    prisma.booking.count({ where }),
    prisma.booking.findMany({
      where,
      skip,
      take: limit,
      orderBy: { createdAt: 'desc' },
      include: {
        customer: { select: { id: true, name: true, email: true } },
        provider: { select: { id: true, businessName: true } },
        service: { select: { id: true, title: true } },
      },
    }),
  ]);

  return {
    items: bookings.map((b) => ({
      id: b.id,
      bookingCode: b.bookingCode,
      status: b.status,
      scheduledDate: b.scheduledDate.toISOString().slice(0, 10),
      startTime: b.startTime,
      endTime: b.endTime,
      price: toNumber(b.price),
      address: b.address,
      customer: b.customer,
      provider: b.provider,
      service: b.service,
      createdAt: b.createdAt,
    })),
    meta: paginatedMeta(total, page, limit),
  };
}

module.exports = {
  getAdminDashboard,
  listUsers,
  updateUserActiveStatus,
  listAllProviders,
  updateProviderApproval,
  listAllBookings,
};

const { prisma } = require('../config/prisma');
const { generateComplaintCode } = require('../utils/bookingRules');
const { parsePagination, paginatedMeta } = require('../utils/helpers');
const { NotFoundError, ForbiddenError } = require('../utils/errors');

async function createComplaint(user, data) {
  if (data.bookingId) {
    const booking = await prisma.booking.findUnique({ where: { id: data.bookingId } });
    if (!booking) throw new NotFoundError('Referenced booking not found.');
    if (user.role === 'CUSTOMER' && booking.customerId !== user.id) {
      throw new ForbiddenError('You can only raise complaints about your own bookings.');
    }
  }

  return prisma.$transaction(async (tx) => {
    const complaint = await tx.complaint.create({
      data: {
        complaintCode: generateComplaintCode(),
        bookingId: data.bookingId || null,
        raisedBy: user.id,
        subject: data.subject,
        details: data.details,
        status: 'OPEN',
      },
    });

    const admins = await tx.user.findMany({ where: { role: 'ADMIN', isActive: true }, select: { id: true } });
    if (admins.length > 0) {
      await tx.notification.createMany({
        data: admins.map((a) => ({
          userId: a.id,
          bookingId: data.bookingId || null,
          type: 'COMPLAINT_OPENED',
          title: `New complaint ${complaint.complaintCode}`,
          message: `${user.name}: ${data.subject}`,
          link: '/admin/complaints',
        })),
      });
    }

    return complaint;
  });
}

async function listComplaints(user, query = {}) {
  const { page, limit, skip } = parsePagination(query, { page: 1, limit: 15, maxLimit: 50 });
  const where = {};

  if (user.role !== 'ADMIN') {
    where.raisedBy = user.id;
  }
  if (query.status && query.status !== 'ALL') {
    where.status = query.status.toUpperCase();
  }

  const [total, items] = await Promise.all([
    prisma.complaint.count({ where }),
    prisma.complaint.findMany({
      where,
      skip,
      take: limit,
      orderBy: { createdAt: 'desc' },
      include: {
        raiser: { select: { id: true, name: true, email: true, role: true } },
        handler: { select: { id: true, name: true } },
        booking: { select: { id: true, bookingCode: true, status: true } },
      },
    }),
  ]);

  return { items, meta: paginatedMeta(total, page, limit) };
}

async function updateComplaint(adminUser, id, data) {
  const existing = await prisma.complaint.findUnique({ where: { id } });
  if (!existing) throw new NotFoundError('Complaint not found.');

  return prisma.$transaction(async (tx) => {
    const updated = await tx.complaint.update({
      where: { id },
      data: {
        status: data.status,
        resolutionNote: data.resolutionNote ?? existing.resolutionNote,
        handledBy: adminUser.id,
      },
      include: {
        raiser: { select: { id: true, name: true, email: true } },
        handler: { select: { id: true, name: true } },
        booking: { select: { id: true, bookingCode: true } },
      },
    });

    await tx.notification.create({
      data: {
        userId: existing.raisedBy,
        bookingId: existing.bookingId,
        type: 'COMPLAINT_UPDATED',
        title: `Complaint ${existing.complaintCode} updated`,
        message: `Status changed to ${data.status}.${data.resolutionNote ? ` Note: ${data.resolutionNote}` : ''}`,
        link: '/customer/notifications',
      },
    });

    return updated;
  });
}

module.exports = { createComplaint, listComplaints, updateComplaint };

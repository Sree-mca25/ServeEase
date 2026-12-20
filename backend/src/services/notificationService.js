const { prisma } = require('../config/prisma');
const { NotFoundError, ForbiddenError } = require('../utils/errors');

async function listNotifications(userId, { unreadOnly = false, limit = 50 } = {}) {
  const where = { userId };
  if (unreadOnly) where.isRead = false;

  const [items, unreadCount] = await Promise.all([
    prisma.notification.findMany({
      where,
      orderBy: { createdAt: 'desc' },
      take: limit,
    }),
    prisma.notification.count({ where: { userId, isRead: false } }),
  ]);

  return { items, unreadCount };
}

async function markAsRead(userId, notificationId) {
  const notification = await prisma.notification.findUnique({ where: { id: notificationId } });
  if (!notification) throw new NotFoundError('Notification not found.');
  if (notification.userId !== userId) {
    throw new ForbiddenError('You cannot modify another user\'s notifications.');
  }
  return prisma.notification.update({
    where: { id: notificationId },
    data: { isRead: true },
  });
}

async function markAllAsRead(userId) {
  await prisma.notification.updateMany({
    where: { userId, isRead: false },
    data: { isRead: true },
  });
  return { unreadCount: 0 };
}

module.exports = { listNotifications, markAsRead, markAllAsRead };

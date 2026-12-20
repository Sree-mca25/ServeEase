const { prisma } = require('../config/prisma');
const { hashPassword, comparePassword } = require('../utils/password');
const { signToken } = require('../utils/jwt');
const { sanitizeUser, toNumber } = require('../utils/helpers');
const { ConflictError, UnauthorizedError, BadRequestError } = require('../utils/errors');

async function registerUser(data) {
  // Public registration strictly forbids ADMIN accounts
  if (data.role !== 'CUSTOMER' && data.role !== 'SERVICE_PROVIDER') {
    throw new BadRequestError('Public registration only supports Customer or Service Provider accounts.');
  }

  const existing = await prisma.user.findUnique({ where: { email: data.email } });
  if (existing) {
    throw new ConflictError('An account with this email already exists.', 'EMAIL_ALREADY_EXISTS');
  }

  const passwordHash = await hashPassword(data.password);

  const user = await prisma.$transaction(async (tx) => {
    const created = await tx.user.create({
      data: {
        name: data.name,
        email: data.email,
        phone: data.phone || null,
        passwordHash,
        role: data.role,
      },
    });

    if (data.role === 'SERVICE_PROVIDER') {
      await tx.providerProfile.create({
        data: {
          userId: created.id,
          businessName: data.businessName || `${data.name}'s Services`,
          bio: data.bio || null,
          experienceYears: data.experienceYears || 0,
          serviceAreas: data.serviceAreas || ['Indiranagar'],
          primaryCategory: data.primaryCategory || null,
          startingPrice: data.startingPrice || null,
          approvalStatus: 'PENDING',
        },
      });

      // Notify admins about new pending provider
      const admins = await tx.user.findMany({ where: { role: 'ADMIN', isActive: true }, select: { id: true } });
      if (admins.length > 0) {
        await tx.notification.createMany({
          data: admins.map((admin) => ({
            userId: admin.id,
            type: 'PROVIDER_PENDING',
            title: 'New provider application',
            message: `${data.businessName || data.name} registered and is waiting for approval.`,
            link: '/admin/approvals',
          })),
        });
      }
    }

    return tx.user.findUnique({
      where: { id: created.id },
      include: { providerProfile: true },
    });
  });

  const token = signToken({ sub: user.id, role: user.role });
  return { user: formatUser(user), token };
}

async function loginUser({ email, password }) {
  const user = await prisma.user.findUnique({
    where: { email },
    include: { providerProfile: true },
  });

  if (!user) {
    throw new UnauthorizedError('Invalid email or password.');
  }

  if (!user.isActive) {
    throw new UnauthorizedError('This account has been deactivated. Please contact support.');
  }

  const valid = await comparePassword(password, user.passwordHash);
  if (!valid) {
    throw new UnauthorizedError('Invalid email or password.');
  }

  const token = signToken({ sub: user.id, role: user.role });
  return { user: formatUser(user), token };
}

async function getCurrentUser(userId) {
  const user = await prisma.user.findUnique({
    where: { id: userId },
    include: { providerProfile: true },
  });
  if (!user) {
    throw new UnauthorizedError('User not found.');
  }
  return formatUser(user);
}

async function updateCurrentUser(userId, data) {
  const user = await prisma.user.update({
    where: { id: userId },
    data: {
      ...(data.name !== undefined ? { name: data.name } : {}),
      ...(data.phone !== undefined ? { phone: data.phone || null } : {}),
      ...(data.avatarUrl !== undefined ? { avatarUrl: data.avatarUrl || null } : {}),
    },
    include: { providerProfile: true },
  });
  return formatUser(user);
}

function formatUser(user) {
  const safe = sanitizeUser(user);
  if (safe.providerProfile) {
    safe.providerProfile = {
      ...safe.providerProfile,
      startingPrice: toNumber(safe.providerProfile.startingPrice),
    };
  }
  return safe;
}

module.exports = { registerUser, loginUser, getCurrentUser, updateCurrentUser };

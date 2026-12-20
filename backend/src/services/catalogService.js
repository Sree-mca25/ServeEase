const { prisma } = require('../config/prisma');
const { parsePagination, paginatedMeta, toNumber, slugify } = require('../utils/helpers');
const { NotFoundError, ForbiddenError, ConflictError } = require('../utils/errors');

// --- Categories ---
async function listCategories({ includeInactive = false } = {}) {
  const where = includeInactive ? {} : { isActive: true };
  const categories = await prisma.category.findMany({
    where,
    orderBy: [{ sortOrder: 'asc' }, { name: 'asc' }],
    include: {
      _count: {
        select: {
          services: {
            where: { isActive: true, provider: { approvalStatus: 'APPROVED' } },
          },
        },
      },
    },
  });

  return categories.map((c) => ({
    id: c.id,
    name: c.name,
    slug: c.slug,
    description: c.description,
    icon: c.icon,
    isActive: c.isActive,
    sortOrder: c.sortOrder,
    serviceCount: c._count.services,
  }));
}

async function createCategory(data) {
  const slug = slugify(data.name);
  const existing = await prisma.category.findFirst({
    where: { OR: [{ slug }, { name: { equals: data.name, mode: 'insensitive' } }] },
  });
  if (existing) {
    throw new ConflictError('A category with this name already exists.');
  }
  return prisma.category.create({
    data: {
      name: data.name,
      slug,
      description: data.description || null,
      icon: data.icon || 'Briefcase',
      sortOrder: data.sortOrder ?? 10,
      isActive: data.isActive ?? true,
    },
  });
}

async function updateCategory(id, data) {
  const existing = await prisma.category.findUnique({ where: { id } });
  if (!existing) throw new NotFoundError('Category not found.');
  return prisma.category.update({
    where: { id },
    data: {
      ...(data.name !== undefined ? { name: data.name, slug: slugify(data.name) } : {}),
      ...(data.description !== undefined ? { description: data.description } : {}),
      ...(data.icon !== undefined ? { icon: data.icon } : {}),
      ...(data.sortOrder !== undefined ? { sortOrder: data.sortOrder } : {}),
      ...(data.isActive !== undefined ? { isActive: data.isActive } : {}),
    },
  });
}

// --- Services ---
function formatService(service, ratingMap = null) {
  const providerReviews = ratingMap?.get(service.providerId) || { avg: 0, count: 0 };
  return {
    id: service.id,
    title: service.title,
    description: service.description,
    price: toNumber(service.price),
    durationMinutes: service.durationMinutes,
    serviceArea: service.serviceArea,
    imageUrl: service.imageUrl,
    isActive: service.isActive,
    createdAt: service.createdAt,
    category: service.category
      ? { id: service.category.id, name: service.category.name, slug: service.category.slug, icon: service.category.icon }
      : null,
    provider: service.provider
      ? {
          id: service.provider.id,
          businessName: service.provider.businessName,
          approvalStatus: service.provider.approvalStatus,
          experienceYears: service.provider.experienceYears,
          serviceAreas: service.provider.serviceAreas,
          rating: providerReviews.avg,
          reviewCount: providerReviews.count,
          user: service.provider.user
            ? { id: service.provider.user.id, name: service.provider.user.name }
            : null,
        }
      : null,
  };
}

async function getProviderRatingsMap(providerIds) {
  const map = new Map();
  if (!providerIds || providerIds.length === 0) return map;
  const groups = await prisma.review.groupBy({
    by: ['providerId'],
    where: { providerId: { in: providerIds } },
    _avg: { rating: true },
    _count: { _all: true },
  });
  for (const g of groups) {
    map.set(g.providerId, {
      avg: g._avg.rating ? Number(g._avg.rating.toFixed(1)) : 0,
      count: g._count._all,
    });
  }
  return map;
}

async function listServices(query = {}, options = {}) {
  const { page, limit, skip } = parsePagination(query, { page: 1, limit: 12, maxLimit: 50 });

  const where = {};

  if (options.mineProviderId) {
    where.providerId = options.mineProviderId;
  } else if (!options.includeAll) {
    where.isActive = true;
    where.provider = { approvalStatus: 'APPROVED' };
  }

  if (query.category && query.category.toLowerCase() !== 'all') {
    const cat = query.category.trim();
    where.category = {
      OR: [
        { id: cat },
        { slug: { equals: cat, mode: 'insensitive' } },
        { name: { equals: cat, mode: 'insensitive' } },
      ],
    };
  }

  if (query.area && query.area.toLowerCase() !== 'all') {
    const area = query.area.trim();
    where.AND = [
      ...(where.AND || []),
      {
        OR: [
          { serviceArea: { contains: area, mode: 'insensitive' } },
          { provider: { serviceAreas: { has: area } } },
        ],
      },
    ];
  }

  if (query.minPrice !== undefined && query.minPrice !== '') {
    const min = Number(query.minPrice);
    if (Number.isFinite(min)) {
      where.price = { ...(where.price || {}), gte: min };
    }
  }
  if (query.maxPrice !== undefined && query.maxPrice !== '') {
    const max = Number(query.maxPrice);
    if (Number.isFinite(max)) {
      where.price = { ...(where.price || {}), lte: max };
    }
  }

  if (query.search && query.search.trim() !== '') {
    const term = query.search.trim();
    where.OR = [
      { title: { contains: term, mode: 'insensitive' } },
      { description: { contains: term, mode: 'insensitive' } },
      { serviceArea: { contains: term, mode: 'insensitive' } },
      { provider: { businessName: { contains: term, mode: 'insensitive' } } },
      { provider: { user: { name: { contains: term, mode: 'insensitive' } } } },
      { category: { name: { contains: term, mode: 'insensitive' } } },
    ];
  }

  let orderBy = [{ createdAt: 'desc' }];
  if (query.sort === 'price_asc') orderBy = [{ price: 'asc' }];
  if (query.sort === 'price_desc') orderBy = [{ price: 'desc' }];
  if (query.sort === 'duration_asc') orderBy = [{ durationMinutes: 'asc' }];

  const [total, services] = await Promise.all([
    prisma.service.count({ where }),
    prisma.service.findMany({
      where,
      skip,
      take: limit,
      orderBy,
      include: {
        category: true,
        provider: {
          include: { user: { select: { id: true, name: true } } },
        },
      },
    }),
  ]);

  const providerIds = [...new Set(services.map((s) => s.providerId))];
  const ratingMap = await getProviderRatingsMap(providerIds);

  return {
    items: services.map((s) => formatService(s, ratingMap)),
    meta: paginatedMeta(total, page, limit),
  };
}

async function getServiceById(id) {
  const service = await prisma.service.findUnique({
    where: { id },
    include: {
      category: true,
      provider: {
        include: { user: { select: { id: true, name: true } } },
      },
    },
  });
  if (!service) throw new NotFoundError('Service not found.');
  const ratingMap = await getProviderRatingsMap([service.providerId]);
  return formatService(service, ratingMap);
}

async function createService(user, data) {
  const providerProfile = user.providerProfile || (await prisma.providerProfile.findUnique({ where: { userId: user.id } }));
  if (!providerProfile) {
    throw new ForbiddenError('Provider profile not found for this account.');
  }

  const category = await prisma.category.findUnique({ where: { id: data.categoryId } });
  if (!category) throw new NotFoundError('Selected category does not exist.');

  const service = await prisma.service.create({
    data: {
      providerId: providerProfile.id,
      categoryId: data.categoryId,
      title: data.title,
      description: data.description || null,
      price: data.price,
      durationMinutes: data.durationMinutes || 60,
      serviceArea: data.serviceArea || providerProfile.serviceAreas?.[0] || null,
      imageUrl: data.imageUrl || null,
      isActive: data.isActive ?? true,
    },
    include: {
      category: true,
      provider: { include: { user: { select: { id: true, name: true } } } },
    },
  });

  return formatService(service);
}

async function updateService(user, serviceId, data) {
  const service = await prisma.service.findUnique({ where: { id: serviceId } });
  if (!service) throw new NotFoundError('Service not found.');

  if (user.role !== 'ADMIN') {
    const providerProfile = user.providerProfile || (await prisma.providerProfile.findUnique({ where: { userId: user.id } }));
    if (!providerProfile || service.providerId !== providerProfile.id) {
      throw new ForbiddenError('You can only update your own services.');
    }
  }

  if (data.categoryId) {
    const category = await prisma.category.findUnique({ where: { id: data.categoryId } });
    if (!category) throw new NotFoundError('Selected category does not exist.');
  }

  const updated = await prisma.service.update({
    where: { id: serviceId },
    data: {
      ...(data.categoryId !== undefined ? { categoryId: data.categoryId } : {}),
      ...(data.title !== undefined ? { title: data.title } : {}),
      ...(data.description !== undefined ? { description: data.description } : {}),
      ...(data.price !== undefined ? { price: data.price } : {}),
      ...(data.durationMinutes !== undefined ? { durationMinutes: data.durationMinutes } : {}),
      ...(data.serviceArea !== undefined ? { serviceArea: data.serviceArea } : {}),
      ...(data.imageUrl !== undefined ? { imageUrl: data.imageUrl || null } : {}),
      ...(data.isActive !== undefined ? { isActive: data.isActive } : {}),
    },
    include: {
      category: true,
      provider: { include: { user: { select: { id: true, name: true } } } },
    },
  });

  return formatService(updated);
}

async function deleteService(user, serviceId) {
  const service = await prisma.service.findUnique({ where: { id: serviceId } });
  if (!service) throw new NotFoundError('Service not found.');

  if (user.role !== 'ADMIN') {
    const providerProfile = user.providerProfile || (await prisma.providerProfile.findUnique({ where: { userId: user.id } }));
    if (!providerProfile || service.providerId !== providerProfile.id) {
      throw new ForbiddenError('You can only remove your own services.');
    }
  }

  // Soft-disable if bookings reference this service to preserve booking history
  const bookingCount = await prisma.booking.count({ where: { serviceId } });
  if (bookingCount > 0) {
    await prisma.service.update({ where: { id: serviceId }, data: { isActive: false } });
    return { deactivated: true };
  }
  await prisma.service.delete({ where: { id: serviceId } });
  return { deleted: true };
}

module.exports = {
  listCategories,
  createCategory,
  updateCategory,
  listServices,
  getServiceById,
  createService,
  updateService,
  deleteService,
  getProviderRatingsMap,
};

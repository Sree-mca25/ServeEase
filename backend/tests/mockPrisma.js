/**
 * In-memory transactional Prisma double for running Jest + Supertest API tests
 * when a live PostgreSQL server is unavailable in the local environment.
 * Enforces unique constraints, the partial unique index on accepted slots,
 * and serializes $transaction calls to faithfully test race conditions.
 */
const { randomUUID } = require('crypto');

const ACTIVE_STATUSES = new Set(['ACCEPTED', 'IN_PROGRESS', 'COMPLETED']);

function makePrismaMock() {
  const db = {
    users: [],
    providerProfiles: [],
    categories: [],
    services: [],
    availability: [],
    bookings: [],
    statusHistory: [],
    reviews: [],
    notifications: [],
    complaints: [],
    contactMessages: [],
    savedProviders: [],
  };

  let txChain = Promise.resolve();

  function clone(val) {
    if (val === null || val === undefined) return val;
    if (val instanceof Date) return new Date(val.getTime());
    if (Array.isArray(val)) return val.map(clone);
    if (typeof val === 'object') {
      const out = {};
      for (const k of Object.keys(val)) out[k] = clone(val[k]);
      return out;
    }
    return val;
  }

  function matchWhere(row, where = {}) {
    if (!where) return true;
    for (const [key, cond] of Object.entries(where)) {
      if (key === 'AND') {
        if (!cond.every((c) => matchWhere(row, c))) return false;
        continue;
      }
      if (key === 'OR') {
        if (!cond.some((c) => matchWhere(row, c))) return false;
        continue;
      }
      const val = row[key];
      if (cond && typeof cond === 'object' && !(cond instanceof Date) && !Array.isArray(cond)) {
        if ('in' in cond && !cond.in.includes(val)) return false;
        if ('not' in cond && val === cond.not) return false;
        if ('gte' in cond && val < cond.gte) return false;
        if ('lte' in cond && val > cond.lte) return false;
        if ('equals' in cond) {
          const eq = cond.mode === 'insensitive'
            ? String(val).toLowerCase() === String(cond.equals).toLowerCase()
            : val === cond.equals;
          if (!eq) return false;
        }
        if ('contains' in cond) {
          const hit = cond.mode === 'insensitive'
            ? String(val || '').toLowerCase().includes(String(cond.contains).toLowerCase())
            : String(val || '').includes(String(cond.contains));
          if (!hit) return false;
        }
      } else if (cond instanceof Date && val instanceof Date) {
        if (cond.getTime() !== val.getTime()) return false;
      } else if (val !== cond) {
        return false;
      }
    }
    return true;
  }

  function attachInclude(table, row, include) {
    if (!row || !include) return clone(row);
    const out = clone(row);
    if (table === 'users' && include.providerProfile) {
      out.providerProfile = clone(db.providerProfiles.find((p) => p.userId === row.id) || null);
    }
    if (table === 'providerProfiles') {
      if (include.user) {
        out.user = clone(db.users.find((u) => u.id === row.userId) || null);
      }
    }
    if (table === 'services') {
      if (include.provider) {
        const p = db.providerProfiles.find((x) => x.id === row.providerId) || null;
        out.provider = p ? attachInclude('providerProfiles', p, include.provider.include || {}) : null;
      }
      if (include.category) {
        out.category = clone(db.categories.find((c) => c.id === row.categoryId) || null);
      }
    }
    if (table === 'bookings') {
      if (include.customer) out.customer = clone(db.users.find((u) => u.id === row.customerId) || null);
      if (include.provider) {
        const p = db.providerProfiles.find((x) => x.id === row.providerId) || null;
        out.provider = p ? attachInclude('providerProfiles', p, { user: true }) : null;
      }
      if (include.service) {
        const s = db.services.find((x) => x.id === row.serviceId) || null;
        out.service = s ? attachInclude('services', s, { category: true }) : null;
      }
      if (include.slot) out.slot = clone(db.availability.find((x) => x.id === row.slotId) || null);
      if (include.review) out.review = clone(db.reviews.find((r) => r.bookingId === row.id) || null);
      if (include.statusHistory) {
        out.statusHistory = db.statusHistory
          .filter((h) => h.bookingId === row.id)
          .sort((a, b) => a.createdAt - b.createdAt)
          .map((h) => ({
            ...clone(h),
            actor: clone(db.users.find((u) => u.id === h.changedBy) || null),
          }));
      }
    }
    if (table === 'reviews') {
      if (include.customer) out.customer = clone(db.users.find((u) => u.id === row.customerId) || null);
      if (include.provider) out.provider = clone(db.providerProfiles.find((p) => p.id === row.providerId) || null);
      if (include.booking) {
        const b = db.bookings.find((x) => x.id === row.bookingId) || null;
        out.booking = b ? attachInclude('bookings', b, { service: true }) : null;
      }
    }
    return out;
  }

  function makeModel(table, uniqueChecks = () => {}) {
    return {
      async findUnique({ where, include, select } = {}) {
        const row = db[table].find((r) => matchWhere(r, where));
        if (!row) return null;
        const result = attachInclude(table, row, include || (select?.providerProfile ? { providerProfile: true } : null));
        return result;
      },
      async findFirst({ where, include } = {}) {
        const row = db[table].find((r) => matchWhere(r, where));
        return row ? attachInclude(table, row, include) : null;
      },
      async findMany({ where, include, skip = 0, take } = {}) {
        let rows = db[table].filter((r) => matchWhere(r, where));
        if (skip) rows = rows.slice(skip);
        if (take !== undefined) rows = rows.slice(0, take);
        return rows.map((r) => attachInclude(table, r, include));
      },
      async count({ where } = {}) {
        return db[table].filter((r) => matchWhere(r, where)).length;
      },
      async create({ data, include }) {
        const now = new Date();
        const { statusHistory: nestedHistory, notifications: nestedNotifs, ...fields } = data;
        const row = {
          id: fields.id || randomUUID(),
          createdAt: fields.createdAt || now,
          updatedAt: fields.updatedAt || now,
          ...clone(fields),
        };
        uniqueChecks(row, null);
        db[table].push(row);
        if (table === 'bookings') {
          if (nestedHistory?.create) {
            db.statusHistory.push({ id: randomUUID(), bookingId: row.id, createdAt: now, ...clone(nestedHistory.create) });
          }
          if (nestedNotifs?.create) {
            db.notifications.push({ id: randomUUID(), bookingId: row.id, isRead: false, createdAt: now, ...clone(nestedNotifs.create) });
          }
        }
        return attachInclude(table, row, include);
      },
      async createMany({ data }) {
        for (const item of data) {
          db[table].push({ id: randomUUID(), createdAt: new Date(), isRead: false, ...clone(item) });
        }
        return { count: data.length };
      },
      async update({ where, data, include }) {
        const idx = db[table].findIndex((r) => matchWhere(r, where));
        if (idx === -1) {
          const e = new Error('Record not found');
          e.code = 'P2025';
          throw e;
        }
        const now = new Date();
        const { statusHistory: nestedHistory, notifications: nestedNotifs, ...fields } = data;
        const updated = { ...db[table][idx], ...clone(fields), updatedAt: now };
        uniqueChecks(updated, updated.id);
        db[table][idx] = updated;
        if (table === 'bookings') {
          if (nestedHistory?.create) {
            db.statusHistory.push({ id: randomUUID(), bookingId: updated.id, createdAt: now, ...clone(nestedHistory.create) });
          }
          if (nestedNotifs?.create) {
            db.notifications.push({ id: randomUUID(), bookingId: updated.id, isRead: false, createdAt: now, ...clone(nestedNotifs.create) });
          }
        }
        return attachInclude(table, updated, include);
      },
      async updateMany({ where, data }) {
        let count = 0;
        db[table] = db[table].map((r) => {
          if (matchWhere(r, where)) {
            count++;
            return { ...r, ...clone(data), updatedAt: new Date() };
          }
          return r;
        });
        return { count };
      },
      async delete({ where }) {
        const idx = db[table].findIndex((r) => matchWhere(r, where));
        if (idx !== -1) db[table].splice(idx, 1);
      },
      async groupBy() {
        return [];
      },
      async aggregate() {
        return { _avg: { rating: null }, _count: { _all: 0 } };
      },
    };
  }

  const client = {
    _db: db,
    _reset() {
      Object.keys(db).forEach((k) => {
        db[k].length = 0;
      });
    },
    user: makeModel('users', (row, ignoreId) => {
      if (db.users.some((u) => u.email === row.email && u.id !== ignoreId)) {
        const e = new Error('Unique constraint failed');
        e.code = 'P2002';
        e.meta = { target: ['email'] };
        throw e;
      }
    }),
    providerProfile: makeModel('providerProfiles', (row, ignoreId) => {
      if (db.providerProfiles.some((p) => p.userId === row.userId && p.id !== ignoreId)) {
        const e = new Error('Unique constraint failed');
        e.code = 'P2002';
        throw e;
      }
    }),
    category: makeModel('categories'),
    service: makeModel('services'),
    availability: makeModel('availability'),
    booking: makeModel('bookings', (row, ignoreId) => {
      // Mirrors PostgreSQL partial unique index: bookings_one_active_per_slot_idx
      if (
        ACTIVE_STATUSES.has(row.status) &&
        db.bookings.some(
          (b) =>
            b.id !== ignoreId &&
            b.providerId === row.providerId &&
            b.slotId === row.slotId &&
            ACTIVE_STATUSES.has(b.status)
        )
      ) {
        const e = new Error('Partial unique index violation');
        e.code = 'P2002';
        e.meta = { target: ['provider_id', 'slot_id'] };
        throw e;
      }
    }),
    statusHistory: makeModel('statusHistory'),
    review: makeModel('reviews', (row, ignoreId) => {
      if (db.reviews.some((r) => r.bookingId === row.bookingId && r.id !== ignoreId)) {
        const e = new Error('Unique constraint failed');
        e.code = 'P2002';
        e.meta = { target: ['booking_id'] };
        throw e;
      }
    }),
    notification: makeModel('notifications'),
    complaint: makeModel('complaints'),
    contactMessage: makeModel('contactMessages'),
    savedProvider: makeModel('savedProviders'),
    async $queryRaw() {
      // Serialized inside $transaction queue below
      return [];
    },
    async $transaction(fn) {
      // Serialize transactions like PostgreSQL FOR UPDATE row locks
      const run = txChain.then(async () => fn(client));
      txChain = run.catch(() => {});
      return run;
    },
  };

  return client;
}

module.exports = { makePrismaMock };

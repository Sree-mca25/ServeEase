process.env.NODE_ENV = 'test';
process.env.JWT_SECRET = 'test-secret-key-for-jest-only-1234567890';
process.env.DATABASE_URL = 'postgresql://postgres:postgres@localhost:5432/serveease_test';
process.env.DATABASE_URL_UNPOOLED = 'postgresql://postgres:postgres@localhost:5432/serveease_test';

const request = require('supertest');
const bcrypt = require('bcryptjs');
const { setPrismaForTesting } = require('../src/config/prisma');
const { makePrismaMock } = require('./mockPrisma');
const { createApp } = require('../src/app');

const mockDb = makePrismaMock();
setPrismaForTesting(mockDb);

const app = createApp();

async function seedTestFixtures() {
  mockDb._reset();
  const hash = await bcrypt.hash('Test@12345', 4);

  const admin = await mockDb.user.create({
    data: { name: 'Admin User', email: 'admin@test.com', passwordHash: hash, role: 'ADMIN', isActive: true },
  });
  const customer1 = await mockDb.user.create({
    data: { name: 'Ananya', email: 'ananya@test.com', passwordHash: hash, role: 'CUSTOMER', isActive: true },
  });
  const customer2 = await mockDb.user.create({
    data: { name: 'Karthik', email: 'karthik@test.com', passwordHash: hash, role: 'CUSTOMER', isActive: true },
  });
  const proUser1 = await mockDb.user.create({
    data: { name: 'Arjun', email: 'arjun@test.com', passwordHash: hash, role: 'SERVICE_PROVIDER', isActive: true },
  });
  const proUser2 = await mockDb.user.create({
    data: { name: 'Vikram', email: 'vikram@test.com', passwordHash: hash, role: 'SERVICE_PROVIDER', isActive: true },
  });

  const provider1 = await mockDb.providerProfile.create({
    data: { userId: proUser1.id, businessName: 'Ravi Electricals', approvalStatus: 'APPROVED', serviceAreas: ['Indiranagar'], experienceYears: 6 },
  });
  const provider2 = await mockDb.providerProfile.create({
    data: { userId: proUser2.id, businessName: 'FixIt Plumbing', approvalStatus: 'APPROVED', serviceAreas: ['Koramangala'], experienceYears: 4 },
  });

  const category = await mockDb.category.create({
    data: { name: 'Electrical', slug: 'electrical', isActive: true },
  });

  const service1 = await mockDb.service.create({
    data: { providerId: provider1.id, categoryId: category.id, title: 'Wiring safety check', price: 499, durationMinutes: 90, isActive: true },
  });

  const tomorrow = new Date();
  tomorrow.setUTCHours(0, 0, 0, 0);
  tomorrow.setUTCDate(tomorrow.getUTCDate() + 1);

  const slot1 = await mockDb.availability.create({
    data: { providerId: provider1.id, slotDate: tomorrow, startTime: '09:00', endTime: '11:00', isBooked: false },
  });
  const slot2 = await mockDb.availability.create({
    data: { providerId: provider1.id, slotDate: tomorrow, startTime: '10:00', endTime: '12:00', isBooked: false },
  });

  return { admin, customer1, customer2, proUser1, proUser2, provider1, provider2, category, service1, slot1, slot2 };
}

async function loginAs(email, password = 'Test@12345') {
  const res = await request(app).post('/api/auth/login').send({ email, password });
  return res.body.data.token;
}

describe('ServeEase API Test Suite', () => {
  let fx;

  beforeEach(async () => {
    fx = await seedTestFixtures();
  });

  describe('Authentication & Registration', () => {
    test('registers a new customer account', async () => {
      const res = await request(app).post('/api/auth/register').send({
        name: 'New Customer',
        email: 'newcust@test.com',
        phone: '+91 90000 11111',
        password: 'Password@123',
        confirmPassword: 'Password@123',
        role: 'CUSTOMER',
      });
      expect(res.status).toBe(201);
      expect(res.body.data.user.role).toBe('CUSTOMER');
      expect(res.body.data.user.passwordHash).toBeUndefined();
    });

    test('blocks duplicate email registration', async () => {
      const res = await request(app).post('/api/auth/register').send({
        name: 'Dup User',
        email: 'ananya@test.com',
        password: 'Password@123',
        role: 'CUSTOMER',
      });
      expect(res.status).toBe(409);
    });

    test('forbids ADMIN self-registration', async () => {
      const res = await request(app).post('/api/auth/register').send({
        name: 'Evil Admin',
        email: 'evil@test.com',
        password: 'Password@123',
        role: 'ADMIN',
      });
      expect(res.status).toBe(400);
    });

    test('logs in valid user and rejects invalid credentials', async () => {
      const ok = await request(app).post('/api/auth/login').send({ email: 'ananya@test.com', password: 'Test@12345' });
      expect(ok.status).toBe(200);
      expect(ok.body.data.token).toBeTruthy();

      const bad = await request(app).post('/api/auth/login').send({ email: 'ananya@test.com', password: 'wrong' });
      expect(bad.status).toBe(401);
    });

    test('rejects unauthenticated access to protected endpoints', async () => {
      const res = await request(app).get('/api/bookings');
      expect(res.status).toBe(401);
    });
  });

  describe('Role-Based Access Control (RBAC) & Ownership', () => {
    test('customer cannot access admin dashboard', async () => {
      const token = await loginAs('ananya@test.com');
      const res = await request(app).get('/api/admin/dashboard').set('Authorization', `Bearer ${token}`);
      expect(res.status).toBe(403);
    });

    test('provider cannot accept another provider booking', async () => {
      const custToken = await loginAs('ananya@test.com');
      const otherProToken = await loginAs('vikram@test.com');

      const created = await request(app)
        .post('/api/bookings')
        .set('Authorization', `Bearer ${custToken}`)
        .send({ serviceId: fx.service1.id, slotId: fx.slot1.id, address: '42 Main Street, Indiranagar' });

      expect(created.status).toBe(201);
      const res = await request(app)
        .patch(`/api/bookings/${created.body.data.id}/accept`)
        .set('Authorization', `Bearer ${otherProToken}`);
      expect(res.status).toBe(403);
    });

    test('customer cannot read another customer private booking', async () => {
      const token1 = await loginAs('ananya@test.com');
      const token2 = await loginAs('karthik@test.com');

      const created = await request(app)
        .post('/api/bookings')
        .set('Authorization', `Bearer ${token1}`)
        .send({ serviceId: fx.service1.id, slotId: fx.slot1.id, address: '42 Main Street, Indiranagar' });

      const forbidden = await request(app)
        .get(`/api/bookings/${created.body.data.id}`)
        .set('Authorization', `Bearer ${token2}`);
      expect(forbidden.status).toBe(403);
    });
  });

  describe('Booking Engine, Concurrency & Lifecycle', () => {
    test('prevents duplicate and simultaneous acceptance for the same slot', async () => {
      const cust1 = await loginAs('ananya@test.com');
      const cust2 = await loginAs('karthik@test.com');
      const pro1 = await loginAs('arjun@test.com');

      const b1 = await request(app)
        .post('/api/bookings')
        .set('Authorization', `Bearer ${cust1}`)
        .send({ serviceId: fx.service1.id, slotId: fx.slot1.id, address: '42 Main Street, Indiranagar' });
      const b2 = await request(app)
        .post('/api/bookings')
        .set('Authorization', `Bearer ${cust2}`)
        .send({ serviceId: fx.service1.id, slotId: fx.slot1.id, address: '18 Cross Road, Koramangala' });

      expect(b1.status).toBe(201);
      expect(b2.status).toBe(201);

      // Simultaneous accept requests
      const [r1, r2] = await Promise.all([
        request(app).patch(`/api/bookings/${b1.body.data.id}/accept`).set('Authorization', `Bearer ${pro1}`),
        request(app).patch(`/api/bookings/${b2.body.data.id}/accept`).set('Authorization', `Bearer ${pro1}`),
      ]);

      const statuses = [r1.status, r2.status].sort();
      expect(statuses).toEqual([200, 409]);
    });

    test('blocks overlapping time-window acceptance (09:00-11:00 vs 10:00-12:00)', async () => {
      const cust1 = await loginAs('ananya@test.com');
      const cust2 = await loginAs('karthik@test.com');
      const pro1 = await loginAs('arjun@test.com');

      const b1 = await request(app)
        .post('/api/bookings')
        .set('Authorization', `Bearer ${cust1}`)
        .send({ serviceId: fx.service1.id, slotId: fx.slot1.id, address: '42 Main Street, Indiranagar' });
      const b2 = await request(app)
        .post('/api/bookings')
        .set('Authorization', `Bearer ${cust2}`)
        .send({ serviceId: fx.service1.id, slotId: fx.slot2.id, address: '18 Cross Road, Koramangala' });

      const first = await request(app).patch(`/api/bookings/${b1.body.data.id}/accept`).set('Authorization', `Bearer ${pro1}`);
      expect(first.status).toBe(200);

      const overlapping = await request(app).patch(`/api/bookings/${b2.body.data.id}/accept`).set('Authorization', `Bearer ${pro1}`);
      expect(overlapping.status).toBe(409);
    });

    test('enforces full lifecycle transitions and rejects invalid jumps', async () => {
      const cust = await loginAs('ananya@test.com');
      const pro = await loginAs('arjun@test.com');

      const created = await request(app)
        .post('/api/bookings')
        .set('Authorization', `Bearer ${cust}`)
        .send({ serviceId: fx.service1.id, slotId: fx.slot1.id, address: '42 Main Street, Indiranagar' });
      const id = created.body.data.id;

      // Cannot review before completion
      const earlyReview = await request(app)
        .post(`/api/bookings/${id}/review`)
        .set('Authorization', `Bearer ${cust}`)
        .send({ rating: 5, comment: 'Too early' });
      expect(earlyReview.status).toBe(400);

      // Cannot jump directly from REQUESTED -> COMPLETED
      const badJump = await request(app)
        .patch(`/api/bookings/${id}/status`)
        .set('Authorization', `Bearer ${pro}`)
        .send({ status: 'COMPLETED' });
      expect(badJump.status).toBe(400);

      // Valid lifecycle: REQUESTED -> ACCEPTED -> IN_PROGRESS -> COMPLETED
      const acc = await request(app).patch(`/api/bookings/${id}/accept`).set('Authorization', `Bearer ${pro}`);
      expect(acc.status).toBe(200);

      const start = await request(app).patch(`/api/bookings/${id}/status`).set('Authorization', `Bearer ${pro}`).send({ status: 'IN_PROGRESS' });
      expect(start.status).toBe(200);

      // Cannot cancel once IN_PROGRESS
      const lateCancel = await request(app).patch(`/api/bookings/${id}/cancel`).set('Authorization', `Bearer ${cust}`).send({});
      expect(lateCancel.status).toBe(400);

      const done = await request(app).patch(`/api/bookings/${id}/status`).set('Authorization', `Bearer ${pro}`).send({ status: 'COMPLETED' });
      expect(done.status).toBe(200);

      // Cannot re-accept a COMPLETED booking
      const reopen = await request(app).patch(`/api/bookings/${id}/accept`).set('Authorization', `Bearer ${pro}`);
      expect(reopen.status).toBe(400);

      // Review succeeds once, duplicate fails with 409
      const rev1 = await request(app).post(`/api/bookings/${id}/review`).set('Authorization', `Bearer ${cust}`).send({ rating: 5, comment: 'Great job!' });
      expect(rev1.status).toBe(201);

      const rev2 = await request(app).post(`/api/bookings/${id}/review`).set('Authorization', `Bearer ${cust}`).send({ rating: 4, comment: 'Second review' });
      expect(rev2.status).toBe(409);

      // Verify status history was recorded for every step (4 entries)
      const detail = await request(app).get(`/api/bookings/${id}`).set('Authorization', `Bearer ${cust}`);
      expect(detail.body.data.statusHistory.length).toBe(4);
    });
  });

  describe('Validation & Contact API', () => {
    test('rejects invalid contact form input and persists valid messages', async () => {
      const bad = await request(app).post('/api/contact').send({ name: 'A', email: 'not-email', topic: 'A booking', message: 'short' });
      expect(bad.status).toBe(400);

      const ok = await request(app).post('/api/contact').send({
        name: 'Sneha',
        email: 'sneha@test.com',
        topic: 'Joining as a pro',
        message: 'I would like to join ServeEase as an electrician.',
      });
      expect(ok.status).toBe(201);
      expect(ok.body.data.topic).toBe('JOIN_PRO');
    });
  });
});

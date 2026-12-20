/**
 * ServeEase development database seed script.
 * Safe to re-run (uses upsert / checks).
 * DEVELOPMENT CREDENTIALS ONLY — never use in production.
 */
require('dotenv').config();
const { PrismaClient } = require('@prisma/client');
const bcrypt = require('bcryptjs');

const prisma = new PrismaClient();

function addDays(base, days) {
  const d = new Date(base);
  d.setUTCHours(0, 0, 0, 0);
  d.setUTCDate(d.getUTCDate() + days);
  return d;
}

function monthsAgo(months) {
  const d = new Date();
  d.setUTCHours(0, 0, 0, 0);
  d.setUTCMonth(d.getUTCMonth() - months);
  return d;
}

const SLOTS = [
  ['09:00', '11:00'],
  ['11:00', '13:00'],
  ['13:00', '15:00'],
  ['15:00', '17:00'],
  ['17:00', '19:00'],
];

async function main() {
  console.log('Seeding ServeEase database...');

  const [adminHash, customerHash, providerHash] = await Promise.all([
    bcrypt.hash('Admin@12345', 10),
    bcrypt.hash('Customer@12345', 10),
    bcrypt.hash('Provider@12345', 10),
  ]);

  // 1. Categories (4 core V1 + 2 optional from screenshots)
  const categoryData = [
    { name: 'Electrical', slug: 'electrical', description: 'Wiring, safety inspections, switches, lighting, and fan installations.', icon: 'Zap', sortOrder: 1 },
    { name: 'Plumbing', slug: 'plumbing', description: 'Leak fixes, pipe fittings, taps, drainage, and bathroom repairs.', icon: 'Droplets', sortOrder: 2 },
    { name: 'Home Cleaning', slug: 'home-cleaning', description: 'Deep home cleaning, kitchen & bath sanitization, and move-in cleanups.', icon: 'Sparkles', sortOrder: 3 },
    { name: 'Appliance Repair', slug: 'appliance-repair', description: 'AC servicing, washing machines, refrigerators, and microwave repairs.', icon: 'Wrench', sortOrder: 4 },
    { name: 'Painting', slug: 'painting', description: 'Interior & exterior walls, touch-ups, waterproofing, and texture coats.', icon: 'Paintbrush', sortOrder: 5 },
    { name: 'Garden Care', slug: 'garden-care', description: 'Lawn restoration, pruning, terrace gardens, and seasonal maintenance.', icon: 'Trees', sortOrder: 6 },
  ];

  const categories = {};
  for (const cat of categoryData) {
    const record = await prisma.category.upsert({
      where: { slug: cat.slug },
      update: { name: cat.name, description: cat.description, icon: cat.icon, sortOrder: cat.sortOrder, isActive: true },
      create: cat,
    });
    categories[cat.slug] = record;
  }

  // 2. Users (Admin + Customers)
  const admin = await prisma.user.upsert({
    where: { email: 'admin@serveease.example' },
    update: {},
    create: {
      name: 'Divya Krishnan',
      email: 'admin@serveease.example',
      phone: '+91 98450 00001',
      passwordHash: adminHash,
      role: 'ADMIN',
    },
  });

  const ananya = await prisma.user.upsert({
    where: { email: 'ananya@serveease.example' },
    update: {},
    create: {
      name: 'Ananya Sharma',
      email: 'ananya@serveease.example',
      phone: '+91 98450 11223',
      passwordHash: customerHash,
      role: 'CUSTOMER',
    },
  });

  const karthik = await prisma.user.upsert({
    where: { email: 'karthik@serveease.example' },
    update: {},
    create: {
      name: 'Karthik Rao',
      email: 'karthik@serveease.example',
      phone: '+91 98450 33445',
      passwordHash: customerHash,
      role: 'CUSTOMER',
    },
  });

  // 3. Providers (6 Approved + 2 Pending)
  const providersSpec = [
    {
      email: 'arjun@serveease.example',
      name: 'Arjun Mehta',
      phone: '+91 98451 10001',
      businessName: 'Ravi Electricals',
      bio: 'Licensed residential electrician with 8 years of experience handling safety checks, MCB panels, wiring repairs, and smart fixtures across Bengaluru.',
      experienceYears: 8,
      serviceAreas: ['Indiranagar', 'Koramangala', 'HSR Layout'],
      primaryCategory: 'Electrical',
      startingPrice: 349,
      approvalStatus: 'APPROVED',
    },
    {
      email: 'vikram@serveease.example',
      name: 'Vikram Rao',
      phone: '+91 98451 10002',
      businessName: 'FixIt Plumbing',
      bio: 'Certified plumbing specialist focused on zero-mess leak detection, bathroom fittings, and quick drain unblocking.',
      experienceYears: 6,
      serviceAreas: ['Indiranagar', 'Whitefield', 'Marathahalli'],
      primaryCategory: 'Plumbing',
      startingPrice: 299,
      approvalStatus: 'APPROVED',
    },
    {
      email: 'priya@serveease.example',
      name: 'Priya Nair',
      phone: '+91 98451 10003',
      businessName: 'SparkClean Co.',
      bio: 'Eco-friendly home cleaning crew using hospital-grade non-toxic supplies for deep cleaning apartments and villas.',
      experienceYears: 5,
      serviceAreas: ['Koramangala', 'Jayanagar', 'Indiranagar'],
      primaryCategory: 'Home Cleaning',
      startingPrice: 599,
      approvalStatus: 'APPROVED',
    },
    {
      email: 'suresh@serveease.example',
      name: 'Suresh Kumar',
      phone: '+91 98451 10004',
      businessName: 'CoolTech Appliances',
      bio: 'Multi-brand appliance engineer servicing split ACs, front-load washing machines, refrigerators, and microwaves.',
      experienceYears: 9,
      serviceAreas: ['HSR Layout', 'BTM Layout', 'Koramangala'],
      primaryCategory: 'Appliance Repair',
      startingPrice: 449,
      approvalStatus: 'APPROVED',
    },
    {
      email: 'deepak@serveease.example',
      name: 'Deepak Verma',
      phone: '+91 98451 10005',
      businessName: 'ColorCraft Painting',
      bio: 'Neat, dust-free interior painting, accent walls, and dampness treatment with guaranteed finish timelines.',
      experienceYears: 7,
      serviceAreas: ['Jayanagar', 'JP Nagar', 'Indiranagar'],
      primaryCategory: 'Painting',
      startingPrice: 899,
      approvalStatus: 'APPROVED',
    },
    {
      email: 'meera@serveease.example',
      name: 'Meera Iyer',
      phone: '+91 98451 10006',
      businessName: 'GreenLeaf Gardens',
      bio: 'Horticulturist and balcony garden designer specializing in garden restoration visits, soil enrichment, and seasonal pruning.',
      experienceYears: 6,
      serviceAreas: ['Indiranagar', 'Koramangala', 'Sadashivanagar'],
      primaryCategory: 'Garden Care',
      startingPrice: 699,
      approvalStatus: 'APPROVED',
    },
    {
      email: 'rohan@serveease.example',
      name: 'Rohan Das',
      phone: '+91 98451 20001',
      businessName: 'QuickFix Home Pros',
      bio: 'Experienced electrician & inverter technician awaiting platform verification.',
      experienceYears: 4,
      serviceAreas: ['Whitefield', 'Bellandur'],
      primaryCategory: 'Electrical',
      startingPrice: 399,
      approvalStatus: 'PENDING',
    },
    {
      email: 'kavya@serveease.example',
      name: 'Kavya Shetty',
      phone: '+91 98451 20002',
      businessName: 'NeatNest Cleaning',
      bio: 'Dedicated two-person apartment cleaning team specializing in kitchen degreasing and bathroom descaling.',
      experienceYears: 3,
      serviceAreas: ['HSR Layout', 'Sarjapur'],
      primaryCategory: 'Home Cleaning',
      startingPrice: 549,
      approvalStatus: 'PENDING',
    },
  ];

  const providers = {};
  for (const spec of providersSpec) {
    const user = await prisma.user.upsert({
      where: { email: spec.email },
      update: {},
      create: {
        name: spec.name,
        email: spec.email,
        phone: spec.phone,
        passwordHash: providerHash,
        role: 'SERVICE_PROVIDER',
      },
    });
    const profile = await prisma.providerProfile.upsert({
      where: { userId: user.id },
      update: {},
      create: {
        userId: user.id,
        businessName: spec.businessName,
        bio: spec.bio,
        experienceYears: spec.experienceYears,
        serviceAreas: spec.serviceAreas,
        primaryCategory: spec.primaryCategory,
        startingPrice: spec.startingPrice,
        approvalStatus: spec.approvalStatus,
        approvedAt: spec.approvalStatus === 'APPROVED' ? new Date() : null,
      },
    });
    providers[spec.email] = { user, profile };
  }

  // 4. Services (12 realistic services across all 6 categories)
  const servicesSpec = [
    { key: 'wiring-check', provider: 'arjun@serveease.example', category: 'electrical', title: 'Home wiring safety check', description: 'Complete inspection of distribution board, earthing, sockets, and overload protection.', price: 499, durationMinutes: 90, serviceArea: 'Indiranagar', imageUrl: 'https://images.unsplash.com/photo-1621905251189-08b45d6a269e?w=400&h=300&fit=crop' },
    { key: 'fan-install', provider: 'arjun@serveease.example', category: 'electrical', title: 'Ceiling fan installation', description: 'Safe mounting, wiring, balancing, and regulator testing for standard ceiling fans.', price: 349, durationMinutes: 60, serviceArea: 'Koramangala', imageUrl: 'https://images.unsplash.com/photo-1581092160562-40aa08e78837?w=400&h=300&fit=crop' },
    { key: 'pipe-leak', provider: 'vikram@serveease.example', category: 'plumbing', title: 'Tap & pipe leak repair', description: 'Diagnosis and permanent seal/replacement for leaking taps, valves, and under-sink pipes.', price: 349, durationMinutes: 60, serviceArea: 'Indiranagar', imageUrl: 'https://images.unsplash.com/photo-1607472586893-edb57bdc0e39?w=400&h=300&fit=crop' },
    { key: 'drain-clean', provider: 'vikram@serveease.example', category: 'plumbing', title: 'Drain block clearing', description: 'Mechanical clearing for clogged kitchen sinks, floor traps, and bathroom drains.', price: 499, durationMinutes: 75, serviceArea: 'Whitefield', imageUrl: 'https://images.unsplash.com/photo-1585704032915-c3400ca199e7?w=400&h=300&fit=crop' },
    { key: 'deep-clean', provider: 'priya@serveease.example', category: 'home-cleaning', title: 'Full home deep clean', description: 'Top-to-bottom scrubbing of floors, kitchen cabinets, bathrooms, fans, and windows.', price: 1299, durationMinutes: 240, serviceArea: 'Koramangala', imageUrl: 'https://images.unsplash.com/photo-1581578731548-c64695cc6952?w=400&h=300&fit=crop' },
    { key: 'bath-clean', provider: 'priya@serveease.example', category: 'home-cleaning', title: 'Kitchen & bath sanitization', description: 'Descaling of tiles, taps, chimney exterior, and countertop sanitization.', price: 599, durationMinutes: 120, serviceArea: 'Jayanagar', imageUrl: 'https://images.unsplash.com/photo-1563453392212-326f5e854473?w=400&h=300&fit=crop' },
    { key: 'ac-service', provider: 'suresh@serveease.example', category: 'appliance-repair', title: 'Split AC foam jet service', description: 'Filter wash, coil foam cleaning, drain line flush, and cooling performance check.', price: 599, durationMinutes: 90, serviceArea: 'HSR Layout', imageUrl: 'https://images.unsplash.com/photo-1621905252507-b35492cc74b4?w=400&h=300&fit=crop' },
    { key: 'washer-repair', provider: 'suresh@serveease.example', category: 'appliance-repair', title: 'Washing machine diagnostics', description: 'Drum, motor, inlet valve, and PCB inspection with upfront repair estimate.', price: 449, durationMinutes: 60, serviceArea: 'BTM Layout', imageUrl: 'https://images.unsplash.com/photo-1626806787461-102c1bfaaea1?w=400&h=300&fit=crop' },
    { key: 'room-paint', provider: 'deepak@serveease.example', category: 'painting', title: 'Single room refresh paint', description: 'Two coats of low-VOC emulsion paint with masking tape protection and post-job cleanup.', price: 1899, durationMinutes: 300, serviceArea: 'Jayanagar', imageUrl: 'https://images.unsplash.com/photo-1562259949-e8e7689d7828?w=400&h=300&fit=crop' },
    { key: 'wall-touchup', provider: 'deepak@serveease.example', category: 'painting', title: 'Wall dampness & touch-up', description: 'Crack filling, anti-damp primer patch, and color-matched spot repainting.', price: 899, durationMinutes: 150, serviceArea: 'Indiranagar', imageUrl: 'https://images.unsplash.com/photo-1589939705384-5185137a7f0f?w=400&h=300&fit=crop' },
    { key: 'garden-restore', provider: 'meera@serveease.example', category: 'garden-care', title: 'Garden restoration visit', description: 'Weeding, pruning, soil aeration, organic compost top-up, and plant health check.', price: 999, durationMinutes: 150, serviceArea: 'Indiranagar', imageUrl: 'https://images.unsplash.com/photo-1416879595882-3373a0480b5b?w=400&h=300&fit=crop' },
    { key: 'balcony-care', provider: 'meera@serveease.example', category: 'garden-care', title: 'Balcony planter setup', description: 'Repotting, drainage layer refresh, seasonal flowering arrangement, and watering plan.', price: 699, durationMinutes: 90, serviceArea: 'Koramangala', imageUrl: 'https://images.unsplash.com/photo-1466692476868-aef1dfb1e735?w=400&h=300&fit=crop' },
  ];

  const services = {};
  for (const svc of servicesSpec) {
    const providerProfileId = providers[svc.provider].profile.id;
    const existing = await prisma.service.findFirst({
      where: { providerId: providerProfileId, title: svc.title },
    });
    if (existing) {
      services[svc.key] = existing;
    } else {
      services[svc.key] = await prisma.service.create({
        data: {
          providerId: providerProfileId,
          categoryId: categories[svc.category].id,
          title: svc.title,
          description: svc.description,
          price: svc.price,
          durationMinutes: svc.durationMinutes,
          serviceArea: svc.serviceArea,
          imageUrl: svc.imageUrl,
          isActive: true,
        },
      });
    }
  }

  // 5. Availability slots for approved providers (next 7 days + past sample slots)
  const today = new Date();
  today.setUTCHours(0, 0, 0, 0);

  const approvedEmails = [
    'arjun@serveease.example',
    'vikram@serveease.example',
    'priya@serveease.example',
    'suresh@serveease.example',
    'deepak@serveease.example',
    'meera@serveease.example',
  ];

  for (const email of approvedEmails) {
    const profileId = providers[email].profile.id;
    for (let dayOffset = 0; dayOffset <= 6; dayOffset++) {
      const slotDate = addDays(today, dayOffset);
      for (const [startTime, endTime] of SLOTS) {
        await prisma.availability.upsert({
          where: {
            providerId_slotDate_startTime_endTime: { providerId: profileId, slotDate, startTime, endTime },
          },
          update: {},
          create: { providerId: profileId, slotDate, startTime, endTime, isBooked: false },
        });
      }
    }
  }

  // Helper to create historical/sample slot + booking idempotently
  async function ensureSeedBooking(spec) {
    const existing = await prisma.booking.findUnique({ where: { bookingCode: spec.code } });
    if (existing) return existing;

    const slot = await prisma.availability.upsert({
      where: {
        providerId_slotDate_startTime_endTime: {
          providerId: spec.providerId,
          slotDate: spec.date,
          startTime: spec.startTime,
          endTime: spec.endTime,
        },
      },
      update: { isBooked: ['ACCEPTED', 'IN_PROGRESS', 'COMPLETED'].includes(spec.status) },
      create: {
        providerId: spec.providerId,
        slotDate: spec.date,
        startTime: spec.startTime,
        endTime: spec.endTime,
        isBooked: ['ACCEPTED', 'IN_PROGRESS', 'COMPLETED'].includes(spec.status),
      },
    });

    const booking = await prisma.booking.create({
      data: {
        bookingCode: spec.code,
        customerId: spec.customerId,
        providerId: spec.providerId,
        serviceId: spec.serviceId,
        slotId: slot.id,
        scheduledDate: spec.date,
        startTime: spec.startTime,
        endTime: spec.endTime,
        price: spec.price,
        address: spec.address,
        notes: spec.notes,
        status: spec.status,
        paymentMethod: 'PAY_AFTER_SERVICE',
        cancellationReason: spec.cancellationReason || null,
        rejectionReason: spec.rejectionReason || null,
        createdAt: spec.createdAt || spec.date,
      },
    });

    // Build realistic status history trail
    const chain = [];
    if (spec.status === 'REQUESTED') chain.push([null, 'REQUESTED', spec.customerId, 'Booking requested']);
    if (spec.status === 'ACCEPTED') {
      chain.push([null, 'REQUESTED', spec.customerId, 'Booking requested']);
      chain.push(['REQUESTED', 'ACCEPTED', spec.providerUserId, 'Slot confirmed by provider']);
    }
    if (spec.status === 'IN_PROGRESS') {
      chain.push([null, 'REQUESTED', spec.customerId, 'Booking requested']);
      chain.push(['REQUESTED', 'ACCEPTED', spec.providerUserId, 'Slot confirmed by provider']);
      chain.push(['ACCEPTED', 'IN_PROGRESS', spec.providerUserId, 'Technician started the job']);
    }
    if (spec.status === 'COMPLETED') {
      chain.push([null, 'REQUESTED', spec.customerId, 'Booking requested']);
      chain.push(['REQUESTED', 'ACCEPTED', spec.providerUserId, 'Slot confirmed by provider']);
      chain.push(['ACCEPTED', 'IN_PROGRESS', spec.providerUserId, 'Work started on site']);
      chain.push(['IN_PROGRESS', 'COMPLETED', spec.providerUserId, 'Service completed successfully']);
    }
    if (spec.status === 'REJECTED') {
      chain.push([null, 'REQUESTED', spec.customerId, 'Booking requested']);
      chain.push(['REQUESTED', 'REJECTED', spec.providerUserId, spec.rejectionReason || 'Provider unavailable']);
    }
    if (spec.status === 'CANCELLED') {
      chain.push([null, 'REQUESTED', spec.customerId, 'Booking requested']);
      chain.push(['REQUESTED', 'CANCELLED', spec.customerId, spec.cancellationReason || 'Cancelled by customer']);
    }

    for (let i = 0; i < chain.length; i++) {
      const [fromStatus, toStatus, changedBy, note] = chain[i];
      await prisma.statusHistory.create({
        data: {
          bookingId: booking.id,
          fromStatus,
          toStatus,
          changedBy,
          note,
          createdAt: new Date((spec.createdAt || spec.date).getTime() + i * 3600 * 1000),
        },
      });
    }

    return booking;
  }

  // 6. Bookings across every lifecycle status & past months
  const bInProgress = await ensureSeedBooking({
    code: 'SE-2026-1001',
    customerId: ananya.id,
    providerId: providers['arjun@serveease.example'].profile.id,
    providerUserId: providers['arjun@serveease.example'].user.id,
    serviceId: services['wiring-check'].id,
    date: addDays(today, 0),
    startTime: '17:00',
    endTime: '19:00',
    price: 499,
    address: '42, 12th Main Road, Indiranagar, Bengaluru 560038',
    notes: 'Main MCB trips when the geyser and microwave run together.',
    status: 'IN_PROGRESS',
    createdAt: addDays(today, -1),
  });

  const bAccepted = await ensureSeedBooking({
    code: 'SE-2026-1002',
    customerId: ananya.id,
    providerId: providers['vikram@serveease.example'].profile.id,
    providerUserId: providers['vikram@serveease.example'].user.id,
    serviceId: services['pipe-leak'].id,
    date: addDays(today, 2),
    startTime: '11:00',
    endTime: '13:00',
    price: 349,
    address: '42, 12th Main Road, Indiranagar, Bengaluru 560038',
    notes: 'Slow drip beneath the kitchen sink mixer tap.',
    status: 'ACCEPTED',
    createdAt: addDays(today, -1),
  });

  const bCompletedRecent = await ensureSeedBooking({
    code: 'SE-2026-1003',
    customerId: ananya.id,
    providerId: providers['suresh@serveease.example'].profile.id,
    providerUserId: providers['suresh@serveease.example'].user.id,
    serviceId: services['ac-service'].id,
    date: monthsAgo(1),
    startTime: '15:00',
    endTime: '17:00',
    price: 599,
    address: '42, 12th Main Road, Indiranagar, Bengaluru 560038',
    notes: 'Annual foam jet service for bedroom split AC.',
    status: 'COMPLETED',
    createdAt: monthsAgo(1),
  });

  const bCompletedOlder = await ensureSeedBooking({
    code: 'SE-2026-1004',
    customerId: ananya.id,
    providerId: providers['vikram@serveease.example'].profile.id,
    providerUserId: providers['vikram@serveease.example'].user.id,
    serviceId: services['drain-clean'].id,
    date: monthsAgo(3),
    startTime: '09:00',
    endTime: '11:00',
    price: 499,
    address: '42, 12th Main Road, Indiranagar, Bengaluru 560038',
    notes: 'Bathroom floor trap draining slowly.',
    status: 'COMPLETED',
    createdAt: monthsAgo(3),
  });

  const bRequested = await ensureSeedBooking({
    code: 'SE-2026-1005',
    customerId: karthik.id,
    providerId: providers['arjun@serveease.example'].profile.id,
    providerUserId: providers['arjun@serveease.example'].user.id,
    serviceId: services['fan-install'].id,
    date: addDays(today, 1),
    startTime: '09:00',
    endTime: '11:00',
    price: 349,
    address: '18, 4th Cross, Koramangala 4th Block, Bengaluru 560034',
    notes: 'New BLDC fan in the box, ladder available.',
    status: 'REQUESTED',
    createdAt: new Date(),
  });

  const bKarthikCompleted = await ensureSeedBooking({
    code: 'SE-2026-1006',
    customerId: karthik.id,
    providerId: providers['priya@serveease.example'].profile.id,
    providerUserId: providers['priya@serveease.example'].user.id,
    serviceId: services['deep-clean'].id,
    date: monthsAgo(2),
    startTime: '09:00',
    endTime: '11:00',
    price: 1299,
    address: '18, 4th Cross, Koramangala 4th Block, Bengaluru 560034',
    notes: '2BHK deep clean before parents visit.',
    status: 'COMPLETED',
    createdAt: monthsAgo(2),
  });

  const bGardenCompleted = await ensureSeedBooking({
    code: 'SE-2026-1007',
    customerId: karthik.id,
    providerId: providers['meera@serveease.example'].profile.id,
    providerUserId: providers['meera@serveease.example'].user.id,
    serviceId: services['garden-restore'].id,
    date: monthsAgo(1),
    startTime: '11:00',
    endTime: '13:00',
    price: 999,
    address: '18, 4th Cross, Koramangala 4th Block, Bengaluru 560034',
    notes: 'Terrace planters need soil refresh and pruning.',
    status: 'COMPLETED',
    createdAt: monthsAgo(1),
  });

  await ensureSeedBooking({
    code: 'SE-2026-1008',
    customerId: ananya.id,
    providerId: providers['deepak@serveease.example'].profile.id,
    providerUserId: providers['deepak@serveease.example'].user.id,
    serviceId: services['wall-touchup'].id,
    date: addDays(today, -12),
    startTime: '13:00',
    endTime: '15:00',
    price: 899,
    address: '42, 12th Main Road, Indiranagar, Bengaluru 560038',
    notes: 'Changed schedule, rescheduled later.',
    status: 'CANCELLED',
    cancellationReason: 'Plan changed, will rebook next week.',
    createdAt: addDays(today, -14),
  });

  // 7. Reviews (one per completed booking)
  const reviewsSpec = [
    { bookingId: bCompletedRecent.id, customerId: ananya.id, providerId: providers['suresh@serveease.example'].profile.id, rating: 5, comment: 'Suresh arrived right on time, explained the coil dust issue clearly, and left zero mess behind.' },
    { bookingId: bCompletedOlder.id, customerId: ananya.id, providerId: providers['vikram@serveease.example'].profile.id, rating: 5, comment: 'Fast, polite, and fixed the blockage in under 40 minutes.' },
    { bookingId: bKarthikCompleted.id, customerId: karthik.id, providerId: providers['priya@serveease.example'].profile.id, rating: 4, comment: 'Sparkling kitchen and bathrooms. Great attention to detail!' },
    { bookingId: bGardenCompleted.id, customerId: karthik.id, providerId: providers['meera@serveease.example'].profile.id, rating: 5, comment: 'Our balcony looks completely revived. Helpful care instructions too.' },
  ];

  for (const r of reviewsSpec) {
    await prisma.review.upsert({
      where: { bookingId: r.bookingId },
      update: {},
      create: r,
    });
  }

  // 8. Saved providers for Ananya (3 saved pros -> live stat on dashboard)
  const savedTargets = ['arjun@serveease.example', 'vikram@serveease.example', 'meera@serveease.example'];
  for (const email of savedTargets) {
    await prisma.savedProvider.upsert({
      where: {
        customerId_providerId: {
          customerId: ananya.id,
          providerId: providers[email].profile.id,
        },
      },
      update: {},
      create: {
        customerId: ananya.id,
        providerId: providers[email].profile.id,
      },
    });
  }

  // 9. Notifications
  const existingNotifs = await prisma.notification.count({ where: { userId: ananya.id } });
  if (existingNotifs === 0) {
    await prisma.notification.createMany({
      data: [
        {
          userId: ananya.id,
          bookingId: bInProgress.id,
          type: 'STATUS_UPDATE',
          title: 'Work started',
          message: 'Arjun Mehta has started your Home wiring safety check.',
          link: `/customer/bookings/${bInProgress.id}`,
          isRead: false,
        },
        {
          userId: ananya.id,
          bookingId: bAccepted.id,
          type: 'BOOKING_ACCEPTED',
          title: 'Booking accepted',
          message: 'FixIt Plumbing confirmed your Tap & pipe leak repair slot.',
          link: `/customer/bookings/${bAccepted.id}`,
          isRead: false,
        },
        {
          userId: ananya.id,
          bookingId: bCompletedRecent.id,
          type: 'BOOKING_COMPLETED',
          title: 'Service completed',
          message: 'Split AC foam jet service is complete. Thank you for leaving a review!',
          link: `/customer/bookings/${bCompletedRecent.id}`,
          isRead: true,
        },
        {
          userId: providers['arjun@serveease.example'].user.id,
          bookingId: bRequested.id,
          type: 'BOOKING_REQUESTED',
          title: 'New booking request',
          message: 'Karthik Rao requested Ceiling fan installation.',
          link: '/provider/requests',
          isRead: false,
        },
        {
          userId: admin.id,
          type: 'PROVIDER_PENDING',
          title: 'Provider approval needed',
          message: 'QuickFix Home Pros and NeatNest Cleaning are waiting for verification.',
          link: '/admin/approvals',
          isRead: false,
        },
      ],
    });
  }

  // 10. Complaints
  await prisma.complaint.upsert({
    where: { complaintCode: 'C-101' },
    update: {},
    create: {
      complaintCode: 'C-101',
      bookingId: bCompletedOlder.id,
      raisedBy: ananya.id,
      handledBy: admin.id,
      subject: 'Invoice clarification query',
      details: 'Wanted confirmation on the service visit charges for drain clearing.',
      status: 'RESOLVED',
      resolutionNote: 'Confirmed listed price ₹499 with no extra charges applied.',
    },
  });

  await prisma.complaint.upsert({
    where: { complaintCode: 'C-102' },
    update: {},
    create: {
      complaintCode: 'C-102',
      bookingId: bAccepted.id,
      raisedBy: karthik.id,
      subject: 'Delayed arrival on previous visit',
      details: 'Technician arrived 25 minutes after the slot start time during heavy rain.',
      status: 'OPEN',
    },
  });

  // 11. Sample contact message
  const msgCount = await prisma.contactMessage.count();
  if (msgCount === 0) {
    await prisma.contactMessage.create({
      data: {
        name: 'Sneha Kulkarni',
        email: 'sneha@example.com',
        topic: 'JOIN_PRO',
        message: 'I run a small AC repair team in Koramangala and would love to onboard as a verified partner.',
      },
    });
  }

  console.log('Seed completed successfully.');
  console.log('--- DEV CREDENTIALS (change before production!) ---');
  console.log('Admin:    admin@serveease.example / Admin@12345');
  console.log('Customer: ananya@serveease.example / Customer@12345');
  console.log('Provider: arjun@serveease.example / Provider@12345');
}

main()
  .catch((err) => {
    console.error('Seed failed:', err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });

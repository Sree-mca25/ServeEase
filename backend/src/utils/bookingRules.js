const BOOKING_STATUS = {
  REQUESTED: 'REQUESTED',
  ACCEPTED: 'ACCEPTED',
  IN_PROGRESS: 'IN_PROGRESS',
  COMPLETED: 'COMPLETED',
  REJECTED: 'REJECTED',
  CANCELLED: 'CANCELLED',
};

const ALLOWED_TRANSITIONS = {
  REQUESTED: ['ACCEPTED', 'REJECTED', 'CANCELLED'],
  ACCEPTED: ['IN_PROGRESS', 'CANCELLED'],
  IN_PROGRESS: ['COMPLETED'],
  COMPLETED: [],
  REJECTED: [],
  CANCELLED: [],
};

const TERMINAL_STATUSES = new Set(['COMPLETED', 'REJECTED', 'CANCELLED']);
const ACTIVE_SLOT_STATUSES = ['ACCEPTED', 'IN_PROGRESS', 'COMPLETED'];

function canTransition(fromStatus, toStatus) {
  const allowed = ALLOWED_TRANSITIONS[fromStatus] || [];
  return allowed.includes(toStatus);
}

function timeToMinutes(hhmm) {
  const [h, m] = String(hhmm).split(':').map(Number);
  return h * 60 + m;
}

function timesOverlap(startA, endA, startB, endB) {
  return timeToMinutes(startA) < timeToMinutes(endB) && timeToMinutes(startB) < timeToMinutes(endA);
}

function generateBookingCode() {
  const year = new Date().getUTCFullYear();
  const rand = Math.floor(1000 + Math.random() * 9000);
  const tail = Date.now().toString().slice(-3);
  return `SE-${year}-${rand}${tail}`;
}

function generateComplaintCode() {
  const rand = Math.floor(100 + Math.random() * 900);
  const tail = Date.now().toString().slice(-2);
  return `C-${rand}${tail}`;
}

module.exports = {
  BOOKING_STATUS,
  ALLOWED_TRANSITIONS,
  TERMINAL_STATUSES,
  ACTIVE_SLOT_STATUSES,
  canTransition,
  timeToMinutes,
  timesOverlap,
  generateBookingCode,
  generateComplaintCode,
};

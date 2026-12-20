const { prisma } = require('../config/prisma');

const TOPIC_MAP = {
  BOOKING: 'BOOKING',
  'A booking': 'BOOKING',
  ACCOUNT: 'ACCOUNT',
  'My account': 'ACCOUNT',
  JOIN_PRO: 'JOIN_PRO',
  'Joining as a pro': 'JOIN_PRO',
};

async function submitContactMessage(data) {
  const topic = TOPIC_MAP[data.topic] || 'BOOKING';
  const saved = await prisma.contactMessage.create({
    data: {
      name: data.name,
      email: data.email,
      topic,
      message: data.message,
      status: 'NEW',
    },
  });
  return saved;
}

async function listContactMessages() {
  return prisma.contactMessage.findMany({
    orderBy: { createdAt: 'desc' },
    take: 50,
  });
}

module.exports = { submitContactMessage, listContactMessages };

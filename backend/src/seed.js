/**
 * Seeds the database with an admin, a demo user and sample upcoming events.
 * Admins can only be created this way (registration always creates users).
 *
 *   npm run seed            -> upserts admin/demo user, adds events whose code is missing
 *   npm run seed -- --reset -> wipes events and bookings first
 */
require('dotenv').config();
const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const User = require('./models/User');
const Event = require('./models/Event');
const Booking = require('./models/Booking');

const MONGO_URI = process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/event-booking';
const DAY = 24 * 60 * 60 * 1000;

// Sample events are scheduled in Indian Standard Time regardless of the server's time zone.
const IST_OFFSET_MINUTES = 330;

/** A date `days` from now at the given hour (IST). */
function daysFromNow(days, hour = 19) {
  const d = new Date(Date.now() + days * DAY);
  d.setUTCHours(0, 0, 0, 0);
  return new Date(d.getTime() + (hour * 60 - IST_OFFSET_MINUTES) * 60 * 1000);
}

const ACCOUNTS = [
  { name: 'Admin', email: process.env.ADMIN_EMAIL || 'admin@tixly.dev', password: process.env.ADMIN_PASSWORD || 'admin123', role: 'admin' },
  { name: 'Demo User', email: 'user@tixly.dev', password: 'user1234', role: 'user' },
];

const EVENTS = [
  { eventCode: 'SUNBURN-26', name: 'Sunburn Arena: Neon Nights', venue: 'Mahalaxmi Racecourse, Mumbai', category: 'concert', dateTime: daysFromNow(6, 20), ticketPrice: 2999, seatsAvailable: 250 },
  { eventCode: 'JSCONF-IN', name: 'JSConf India', venue: 'NIMHANS Convention Centre, Bengaluru', category: 'conference', dateTime: daysFromNow(12, 9), ticketPrice: 4500, seatsAvailable: 400 },
  { eventCode: 'IPL-FINAL', name: 'T20 League Final', venue: 'Narendra Modi Stadium, Ahmedabad', category: 'sports', dateTime: daysFromNow(20, 19), ticketPrice: 1800, seatsAvailable: 1000 },
  { eventCode: 'HAMLET-NCPA', name: 'Hamlet — A Modern Retelling', venue: 'NCPA Tata Theatre, Mumbai', category: 'theatre', dateTime: daysFromNow(9, 18), ticketPrice: 1200, seatsAvailable: 120 },
  { eventCode: 'JAZZ-BLR', name: 'Jazz by the Lake', venue: 'Ulsoor Lake Amphitheatre, Bengaluru', category: 'concert', dateTime: daysFromNow(3, 17), ticketPrice: 900, seatsAvailable: 4 },
  { eventCode: 'AI-SUMMIT', name: 'Applied AI Summit', venue: 'HICC, Hyderabad', category: 'conference', dateTime: daysFromNow(30, 10), ticketPrice: 6000, seatsAvailable: 300 },
  { eventCode: 'ISL-DERBY', name: 'Kolkata Football Derby', venue: 'Salt Lake Stadium, Kolkata', category: 'sports', dateTime: daysFromNow(15, 19), ticketPrice: 650, seatsAvailable: 0 },
  { eventCode: 'COMEDY-DEL', name: 'Stand-up Saturday', venue: 'Kamani Auditorium, New Delhi', category: 'theatre', dateTime: daysFromNow(4, 21), ticketPrice: 799, seatsAvailable: 80 },
];

async function seed() {
  await mongoose.connect(MONGO_URI);

  if (process.argv.includes('--reset')) {
    await Promise.all([Event.deleteMany({}), Booking.deleteMany({})]);
    console.log('Cleared events and bookings');
  }

  for (const { password, ...account } of ACCOUNTS) {
    const passwordHash = await bcrypt.hash(password, 10);
    await User.updateOne({ email: account.email }, { ...account, passwordHash }, { upsert: true });
    console.log(`  ${account.role.padEnd(5)} ${account.email} / ${password}`);
  }

  for (const event of EVENTS) {
    await Event.updateOne({ eventCode: event.eventCode }, { $setOnInsert: event }, { upsert: true });
  }
  console.log(`Seeded ${EVENTS.length} events`);
  await mongoose.disconnect();
}

seed().catch(async (err) => {
  console.error('Seeding failed:', err.message);
  await mongoose.disconnect();
  process.exit(1);
});

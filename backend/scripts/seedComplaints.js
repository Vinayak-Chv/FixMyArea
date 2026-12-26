import 'dotenv/config';
import bcrypt from 'bcryptjs';
import mongoose from 'mongoose';
import { connectDB } from '../src/config/db.js';
import { Complaint } from '../src/models/Complaint.js';
import { User } from '../src/models/User.js';

const SAMPLE_COMPLAINTS = [
  {
    category: 'Pothole / road damage',
    description: 'Deep pothole near Colaba Causeway bus stop causing traffic slowdown.',
    status: 'open',
    location: { type: 'Point', coordinates: [72.8311, 18.9151] },
    wardCode: 'A',
    wardName: 'Colaba / Fort',
  },
  {
    category: 'Waterlogging / drainage',
    description: 'Blocked storm drain overflowing onto Hill Road after light rain.',
    status: 'in_progress',
    location: { type: 'Point', coordinates: [72.8295, 19.0544] },
    wardCode: 'H/W',
    wardName: 'Bandra West',
  },
  {
    category: 'Streetlight outage',
    description: 'Three consecutive streetlights out along Link Road near Lokhandwala.',
    status: 'open',
    location: { type: 'Point', coordinates: [72.8276, 19.1411] },
    wardCode: 'K/W',
    wardName: 'Andheri West',
  },
  {
    category: 'Garbage / waste',
    description: 'Uncollected garbage bin overflowing outside Dadar West station.',
    status: 'awaiting_confirmation',
    location: { type: 'Point', coordinates: [72.8424, 19.0185] },
    wardCode: 'G/N',
    wardName: 'Dadar / Mahim',
  },
  {
    category: 'Water supply / leakage',
    description: 'Main pipeline leak wasting potable water near Hiranandani Gardens.',
    status: 'escalated',
    location: { type: 'Point', coordinates: [72.9106, 19.1197] },
    wardCode: 'S',
    wardName: 'Powai / Bhandup',
  },
  {
    category: 'Broken footpath / encroachment',
    description: 'Broken paver blocks and exposed slab on MG Road footpath.',
    status: 'open',
    location: { type: 'Point', coordinates: [72.9081, 19.0861] },
    wardCode: 'N',
    wardName: 'Ghatkopar',
  },
  {
    category: 'Fallen tree / debris',
    description: 'Large fallen branch blocking one lane near Sanjay Gandhi National Park gate.',
    status: 'closed',
    location: { type: 'Point', coordinates: [72.8639, 19.2288] },
    wardCode: 'R/C',
    wardName: 'Borivali',
  },
  {
    category: 'Stray / injured animal',
    description: 'Injured stray dog near Worli Sea Face promenade needing veterinary aid.',
    status: 'open',
    location: { type: 'Point', coordinates: [72.8153, 19.0096] },
    wardCode: 'G/S',
    wardName: 'Worli / Lower Parel',
  },
];

async function seed() {
  await connectDB(process.env.MONGO_URI);

  let seedUser = await User.findOne({ email: 'seed.citizen@fixmyarea.in' });
  if (!seedUser) {
    const passwordHash = await bcrypt.hash('SeedPass123!', 10);
    seedUser = await User.create({
      name: 'Seed Citizen',
      email: 'seed.citizen@fixmyarea.in',
      passwordHash,
      isEmailVerified: true,
      role: 'citizen',
    });
  }

  let inserted = 0;
  for (const item of SAMPLE_COMPLAINTS) {
    const res = await Complaint.updateOne(
      { wardCode: item.wardCode, description: item.description },
      {
        $setOnInsert: {
          ...item,
          createdBy: seedUser._id,
          meTooUsers: [],
          meTooCount: 0,
        },
      },
      { upsert: true }
    );
    if (res.upsertedCount > 0) {
      inserted += 1;
    }
  }

  console.log(`Seed complete. Inserted ${inserted} new complaints (total sample set: ${SAMPLE_COMPLAINTS.length}).`);
  await mongoose.disconnect();
}

seed().catch((err) => {
  console.error('Seed failed:', err);
  process.exit(1);
});

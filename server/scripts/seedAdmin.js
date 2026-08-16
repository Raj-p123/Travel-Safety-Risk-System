const path = require('path');
const dotenv = require('dotenv');
const mongoose = require('mongoose');

dotenv.config({ path: path.join(__dirname, '../.env') });

const User = require('../models/User');

const ADMIN_CREDENTIALS = {
  name: 'SafeRoute Administrator',
  email: 'admin@safroute.com',
  password: 'ChangeMe@123',
  role: 'admin',
  country: 'India'
};

const seedAdminUser = async () => {
  const existingAdmin = await User.findOne({ email: ADMIN_CREDENTIALS.email });

  if (existingAdmin) {
    if (existingAdmin.role !== 'admin') {
      existingAdmin.role = 'admin';
      await existingAdmin.save();
      console.log(`[Admin Seed] Updated existing user (${ADMIN_CREDENTIALS.email}) to role: admin.`);
    } else {
      console.log(`[Admin Seed] Admin user (${ADMIN_CREDENTIALS.email}) already exists with role: admin.`);
    }
    return existingAdmin;
  }

  // Create new admin user (pre-save hook securely hashes the password with bcrypt salt 12)
  const newAdmin = await User.create({
    name: ADMIN_CREDENTIALS.name,
    email: ADMIN_CREDENTIALS.email,
    password: ADMIN_CREDENTIALS.password,
    role: ADMIN_CREDENTIALS.role,
    country: ADMIN_CREDENTIALS.country
  });

  console.log(`[Admin Seed] Successfully created admin user: ${newAdmin.email} (Role: ${newAdmin.role})`);
  return newAdmin;
};

// Execute directly if run via CLI
if (require.main === module) {
  (async () => {
    try {
      const mongoUri = process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/travel_safety_risk';
      await mongoose.connect(mongoUri);
      console.log('MongoDB connected for admin seed.');

      await seedAdminUser();

      await mongoose.disconnect();
      console.log('Admin seed execution finished successfully.');
      process.exit(0);
    } catch (error) {
      console.error('Failed to seed admin user:', error);
      process.exit(1);
    }
  })();
}

module.exports = {
  seedAdminUser,
  ADMIN_CREDENTIALS
};

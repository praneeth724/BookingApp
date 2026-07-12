import * as bcrypt from 'bcrypt';
import dataSource from '../config/data-source';
import { User } from '../users/entities/user.entity';
import { Service } from '../services/entities/service.entity';

/**
 * Seeds a demo admin user and a few sample services so the API can be
 * explored immediately after setup. Idempotent: safe to run more than once.
 *
 * Run with: npm run seed
 */
async function seed() {
  await dataSource.initialize();
  console.log('🌱 Seeding database...');

  const userRepo = dataSource.getRepository(User);
  const serviceRepo = dataSource.getRepository(Service);

  const adminEmail = 'admin@example.com';
  const existingAdmin = await userRepo.findOne({ where: { email: adminEmail } });
  if (!existingAdmin) {
    await userRepo.save(
      userRepo.create({
        name: 'Admin User',
        email: adminEmail,
        password: await bcrypt.hash('Password123', 10),
      }),
    );
    console.log(`  ✔ Created admin user (${adminEmail} / Password123)`);
  } else {
    console.log('  • Admin user already exists, skipping');
  }

  const sampleServices = [
    { title: 'Haircut', description: 'Professional haircut and styling', duration: 30, price: 25.0 },
    { title: 'Massage Therapy', description: 'Full-body relaxation massage', duration: 60, price: 80.0 },
    { title: 'Dental Checkup', description: 'Routine dental examination', duration: 45, price: 50.0 },
  ];

  for (const s of sampleServices) {
    const exists = await serviceRepo.findOne({ where: { title: s.title } });
    if (!exists) {
      await serviceRepo.save(serviceRepo.create(s));
      console.log(`  ✔ Created service: ${s.title}`);
    }
  }

  console.log('✅ Seeding complete.');
  await dataSource.destroy();
}

seed().catch((err) => {
  console.error('❌ Seeding failed:', err);
  process.exit(1);
});

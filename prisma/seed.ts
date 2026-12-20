import 'dotenv/config';
import { PrismaClient } from '@prisma/client';
import { resolveEnvAdmin } from '../server/services/bootstrapAdmin';

const prisma = new PrismaClient();

async function main() {
  const admin = await resolveEnvAdmin();
  if (!admin) {
    console.log(
      'No seed data configured. To provision an admin account, set ADMIN_EMAIL and ADMIN_PASSWORD (min 8 chars) in .env.'
    );
    return;
  }

  await prisma.user.upsert({
    where: { email: admin.email },
    update: {
      name: admin.name,
      role: 'admin',
    },
    create: {
      email: admin.email,
      name: admin.name,
      role: 'admin',
      passwordHash: admin.passwordHash,
      isAdultConfirmed: true,
      acceptedTermsAt: new Date(),
    },
  });

  console.log(`Provisioned admin account for ${admin.email}.`);
}

main()
  .catch((err) => {
    console.error('Seed failed:', err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });

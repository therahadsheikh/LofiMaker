import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function main() {
  const users = await prisma.user.findMany({
    select: {
      email: true,
      role: true,
      emailVerified: true,
      isVerified: true
    }
  });

  console.log('--- Current Users in DB ---');
  console.table(users);
  console.log('---------------------------');
}

main()
  .catch(console.error)
  .finally(() => prisma.$disconnect());

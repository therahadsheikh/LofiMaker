import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

async function main() {
  const email = "mohammadrahadshaikh@gmail.com";
  const password = "admin123"; // Simpler password
  const hashedPassword = await bcrypt.hash(password, 10);

  const admin = await prisma.user.update({
    where: { email },
    data: {
      password: hashedPassword,
      role: 'SUPER_ADMIN',
      emailVerified: true,
      isVerified: true
    }
  });

  console.log('--- Super Admin Password Reset ---');
  console.log(`Email: ${admin.email}`);
  console.log(`New Password: ${password}`);
  console.log('---------------------------------');
}

main()
  .catch(console.error)
  .finally(() => prisma.$disconnect());
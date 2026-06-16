const { PrismaClient } = require('@prisma/client');
const bcrypt = require('bcryptjs');

const prisma = new PrismaClient();

async function main() {
  // Buat admin
  const adminPassword = await bcrypt.hash('admin123', 10);
  
  const admin = await prisma.user.upsert({
    where: { email: 'admin@example.com' },
    update: {},
    create: {
      name: 'Administrator',
      email: 'admin@example.com',
      password: adminPassword,
      role: 'ADMIN',
    },
  });
  console.log('✅ Admin created:', admin.email);

  // Buat user biasa (opsional)
  const userPassword = await bcrypt.hash('user123', 10);
  
  const user = await prisma.user.upsert({
    where: { email: 'user@example.com' },
    update: {},
    create: {
      name: 'User Biasa',
      email: 'user@example.com',
      password: userPassword,
      role: 'USER',
    },
  });
  console.log('✅ User created:', user.email);

  // Buat beberapa kategori
  const categories = [
    { name: 'Gaming Laptop', description: 'Laptop khusus gaming dengan performa tinggi' },
    { name: 'Ultrabook', description: 'Laptop tipis dan ringan untuk mobilitas' },
    { name: 'Business Laptop', description: 'Laptop untuk keperluan bisnis dan produktivitas' },
    { name: 'Entry Level', description: 'Laptop terjangkau untuk pemula' },
  ];

  for (const cat of categories) {
    await prisma.category.upsert({
      where: { name: cat.name },
      update: {},
      create: cat,
    });
  }
  console.log('✅ Categories created');

  console.log('\n📋 AKUN LOGIN:');
  console.log('Admin - Email: admin@example.com | Password: admin123');
  console.log('User  - Email: user@example.com | Password: user123');
}

main()
  .catch((e) => {
    console.error('❌ Error:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
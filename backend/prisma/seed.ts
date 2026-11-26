import bcrypt from 'bcrypt';
import 'dotenv/config';
import { prisma } from '../src/config/prisma';
import { slugify } from '../src/utils/slugify';

async function main() {
  const email = process.env.SEED_ADMIN_EMAIL;
  const password = process.env.SEED_ADMIN_PASSWORD;

  if (!email || !password) {
    throw new Error('SEED_ADMIN_EMAIL and SEED_ADMIN_PASSWORD are required');
  }

  const passwordHash = await bcrypt.hash(password, 12);

  const admin = await prisma.user.upsert({
    where: { email: email.toLowerCase() },
    update: {},
    create: {
      name: 'Admin',
      email: email.toLowerCase(),
      passwordHash,
      role: 'ADMIN',
    },
  });

  await seedCategories();

  console.log(`Admin ready: ${admin.email}`);
}

const categories = [
  {
    name: 'Electronics',
    children: ['Mobiles', 'Laptops', 'Headphones', 'Smart Watches', 'Cameras'],
  },
  {
    name: "Men's Fashion",
    children: ['T-Shirts', 'Shirts', 'Jeans', "Men's Footwear", "Men's Watches"],
  },
  {
    name: "Women's Fashion",
    children: ['Dresses', 'Sarees', 'Kurtis', "Women's Footwear", 'Handbags'],
  },
  {
    name: 'Home & Kitchen',
    children: ['Cookware', 'Furniture', 'Home Decor', 'Bedding', 'Storage'],
  },
  {
    name: 'Books',
    children: ['Fiction', 'Competitive Exams', 'Technology', 'Self Help', "Children's Books"],
  },
  {
    name: 'Beauty & Personal Care',
    children: ['Skincare', 'Haircare', 'Makeup', 'Fragrances', 'Grooming'],
  },
  {
    name: 'Sports & Fitness',
    children: ['Gym Equipment', 'Cricket', 'Yoga', 'Cycling', 'Sportswear'],
  },
  {
    name: 'Toys & Games',
    children: ['Board Games', 'Action Figures', 'Educational Toys', 'Puzzles'],
  },
];

async function seedCategories() {
  for (const item of categories) {
    const parent = await prisma.category.upsert({
      where: { slug: slugify(item.name) },
      update: {},
      create: { name: item.name, slug: slugify(item.name) },
    });

    for (const childName of item.children) {
      await prisma.category.upsert({
        where: { slug: slugify(childName) },
        update: {},
        create: { name: childName, slug: slugify(childName), parentId: parent.id },
      });
    }
  }
}

main()
  .catch((error) => {
    console.log(error);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());

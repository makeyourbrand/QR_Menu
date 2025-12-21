import { db } from "./db";
import { users, restaurants, categories, products } from "@shared/schema";

async function seed() {
  console.log("Seeding database...");

  // Check if demo user already exists
  const existingUsers = await db.select().from(users).limit(1);
  if (existingUsers.length > 0) {
    console.log("Database already has data, skipping seed.");
    return;
  }

  // Create demo user
  const [user] = await db.insert(users).values({
    username: "demo@restaurant.com",
    password: "hashed_password_demo",
  }).returning();

  console.log("Created demo user:", user.username);

  // Create demo restaurant
  const [restaurant] = await db.insert(restaurants).values({
    ownerId: user.id,
    name: "The Urban Bistro",
    logoUrl: null,
    coverImageUrl: null,
  }).returning();

  console.log("Created restaurant:", restaurant.name);

  // Create categories
  const categoryData = [
    { name: "Popular", orderIndex: 0 },
    { name: "Starters", orderIndex: 1 },
    { name: "Mains", orderIndex: 2 },
    { name: "Drinks", orderIndex: 3 },
  ];

  const createdCategories = await db.insert(categories).values(
    categoryData.map(cat => ({
      ...cat,
      restaurantId: restaurant.id,
    }))
  ).returning();

  console.log(`Created ${createdCategories.length} categories`);

  // Create sample products
  const productData = [
    {
      categoryId: createdCategories[0].id, // Popular
      name: "Gourmet Truffle Burger",
      description: "Wagyu beef patty, truffle mayo, caramelized onions, brioche bun.",
      price: "450.00",
      imageUrl: "https://images.unsplash.com/photo-1568901346375-23c9450c58cd?w=800&auto=format&fit=crop&q=60",
      isAvailable: true,
    },
    {
      categoryId: createdCategories[1].id, // Starters
      name: "Classic Caesar Salad",
      description: "Romaine hearts, parmesan crisps, house-made dressing.",
      price: "280.00",
      imageUrl: "https://images.unsplash.com/photo-1546069901-ba9599a7e63c?w=800&auto=format&fit=crop&q=60",
      isAvailable: true,
    },
    {
      categoryId: createdCategories[3].id, // Drinks
      name: "Artisan Cappuccino",
      description: "Double shot espresso, steamed oat milk.",
      price: "120.00",
      imageUrl: "https://images.unsplash.com/photo-1572442388796-11668a67e53d?w=800&auto=format&fit=crop&q=60",
      isAvailable: true,
    },
    {
      categoryId: createdCategories[2].id, // Mains
      name: "Grilled Salmon",
      description: "Atlantic salmon, herb butter, seasonal vegetables.",
      price: "650.00",
      imageUrl: "https://images.unsplash.com/photo-1467003909585-2f8a72700288?w=800&auto=format&fit=crop&q=60",
      isAvailable: true,
    },
    {
      categoryId: createdCategories[2].id, // Mains
      name: "Margherita Pizza",
      description: "Fresh mozzarella, basil, San Marzano tomatoes.",
      price: "420.00",
      imageUrl: "https://images.unsplash.com/photo-1574071318508-1cdbab80d002?w=800&auto=format&fit=crop&q=60",
      isAvailable: false, // Demo out of stock
    },
  ];

  const createdProducts = await db.insert(products).values(
    productData.map(prod => ({
      ...prod,
      restaurantId: restaurant.id,
    }))
  ).returning();

  console.log(`Created ${createdProducts.length} products`);
  console.log("✅ Database seeded successfully!");
}

seed()
  .then(() => process.exit(0))
  .catch((err) => {
    console.error("Error seeding database:", err);
    process.exit(1);
  });

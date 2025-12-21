import type { Restaurant, Category, Product } from "@shared/schema";

// Restaurant API
export async function getMyRestaurants(): Promise<Restaurant[]> {
  const res = await fetch("/api/restaurants/my");
  if (!res.ok) throw new Error("Failed to fetch restaurants");
  return res.json();
}

export async function getRestaurant(id: string): Promise<Restaurant> {
  const res = await fetch(`/api/restaurants/${id}`);
  if (!res.ok) throw new Error("Failed to fetch restaurant");
  return res.json();
}

export async function createRestaurant(data: Partial<Restaurant>): Promise<Restaurant> {
  const res = await fetch("/api/restaurants", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error("Failed to create restaurant");
  return res.json();
}

// Category API
export async function getCategories(restaurantId: string): Promise<Category[]> {
  const res = await fetch(`/api/restaurants/${restaurantId}/categories`);
  if (!res.ok) throw new Error("Failed to fetch categories");
  return res.json();
}

export async function createCategory(restaurantId: string, data: Partial<Category>): Promise<Category> {
  const res = await fetch(`/api/restaurants/${restaurantId}/categories`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error("Failed to create category");
  return res.json();
}

// Product API
export async function getProducts(restaurantId: string): Promise<Product[]> {
  const res = await fetch(`/api/restaurants/${restaurantId}/products`);
  if (!res.ok) throw new Error("Failed to fetch products");
  return res.json();
}

export async function createProduct(restaurantId: string, data: Partial<Product>): Promise<Product> {
  const res = await fetch(`/api/restaurants/${restaurantId}/products`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error("Failed to create product");
  return res.json();
}

export async function updateProduct(id: string, data: Partial<Product>): Promise<Product> {
  const res = await fetch(`/api/products/${id}`, {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error("Failed to update product");
  return res.json();
}

export async function toggleProductAvailability(id: string): Promise<Product> {
  const res = await fetch(`/api/products/${id}/toggle`, {
    method: "POST",
  });
  if (!res.ok) throw new Error("Failed to toggle availability");
  return res.json();
}

export async function deleteProduct(id: string): Promise<void> {
  const res = await fetch(`/api/products/${id}`, {
    method: "DELETE",
  });
  if (!res.ok) throw new Error("Failed to delete product");
}

// Public Menu API
export async function getPublicMenu(restaurantId: string): Promise<{
  restaurant: Restaurant;
  categories: Category[];
  products: Product[];
}> {
  const res = await fetch(`/api/menu/${restaurantId}`);
  if (!res.ok) throw new Error("Failed to fetch menu");
  return res.json();
}

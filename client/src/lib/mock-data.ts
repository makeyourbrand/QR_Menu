import { useState } from "react";
import heroImage from "@assets/generated_images/saas_hero_image.png";
import burgerImage from "@assets/generated_images/gourmet_burger.png";
import saladImage from "@assets/generated_images/fresh_salad.png";
import coffeeImage from "@assets/generated_images/coffee_and_pastry.png";

export type Product = {
  id: string;
  categoryId: string;
  name: string;
  description: string;
  price: number;
  image: string;
  available: boolean;
};

export type Category = {
  id: string;
  name: string;
};

export type Restaurant = {
  id: string;
  name: string;
  logo: string; // Using a placeholder or emoji for now if no image
  coverImage: string;
};

// Initial Mock Data
export const MOCK_RESTAURANT: Restaurant = {
  id: "rest-123",
  name: "The Urban Bistro",
  logo: "UB", 
  coverImage: heroImage,
};

export const MOCK_CATEGORIES: Category[] = [
  { id: "cat-1", name: "Popular" },
  { id: "cat-2", name: "Starters" },
  { id: "cat-3", name: "Mains" },
  { id: "cat-4", name: "Drinks" },
];

export const MOCK_PRODUCTS: Product[] = [
  {
    id: "prod-1",
    categoryId: "cat-1",
    name: "Gourmet Truffle Burger",
    description: "Wagyu beef patty, truffle mayo, caramelized onions, brioche bun.",
    price: 18.50,
    image: burgerImage,
    available: true,
  },
  {
    id: "prod-2",
    categoryId: "cat-2",
    name: "Classic Caesar Salad",
    description: "Romaine hearts, parmesan crisps, house-made dressing.",
    price: 12.00,
    image: saladImage,
    available: true,
  },
  {
    id: "prod-3",
    categoryId: "cat-4",
    name: "Artisan Cappuccino",
    description: "Double shot espresso, steamed oat milk.",
    price: 4.50,
    image: coffeeImage,
    available: true,
  },
  {
    id: "prod-4",
    categoryId: "cat-3",
    name: "Steak Frites",
    description: "Flat iron steak, herb butter, shoestring fries.",
    price: 24.00,
    image: "https://images.unsplash.com/photo-1600891964092-4316c288032e?w=800&auto=format&fit=crop&q=60&ixlib=rb-4.0.3",
    available: false, // Out of stock example
  },
];

// Simple in-memory store for the prototype session
let currentCategories = [...MOCK_CATEGORIES];
let currentProducts = [...MOCK_PRODUCTS];

export const getMenuData = () => {
  return {
    restaurant: MOCK_RESTAURANT,
    categories: currentCategories,
    products: currentProducts,
  };
};

export const addProduct = (product: Product) => {
  currentProducts = [...currentProducts, product];
  return currentProducts;
};

export const toggleProductAvailability = (id: string) => {
  currentProducts = currentProducts.map(p => 
    p.id === id ? { ...p, available: !p.available } : p
  );
  return currentProducts;
};

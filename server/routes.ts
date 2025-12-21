import type { Express } from "express";
import { createServer, type Server } from "http";
import { storage } from "./storage";
import { insertRestaurantSchema, insertCategorySchema, insertProductSchema, updateProductSchema } from "@shared/schema";
import { fromError } from "zod-validation-error";

export async function registerRoutes(
  httpServer: Server,
  app: Express
): Promise<Server> {
  
  // Restaurant routes
  app.get("/api/restaurants/my", async (req, res) => {
    if (!req.user) {
      return res.status(401).json({ error: "Not authenticated" });
    }
    
    try {
      const userRestaurants = await storage.getRestaurantsByOwnerId(req.user.id);
      res.json(userRestaurants);
    } catch (error) {
      res.status(500).json({ error: "Failed to fetch restaurants" });
    }
  });

  app.get("/api/restaurants/:id", async (req, res) => {
    try {
      const restaurant = await storage.getRestaurant(req.params.id);
      if (!restaurant) {
        return res.status(404).json({ error: "Restaurant not found" });
      }
      res.json(restaurant);
    } catch (error) {
      res.status(500).json({ error: "Failed to fetch restaurant" });
    }
  });

  app.post("/api/restaurants", async (req, res) => {
    if (!req.user) {
      return res.status(401).json({ error: "Not authenticated" });
    }
    
    const validation = insertRestaurantSchema.safeParse(req.body);
    if (!validation.success) {
      return res.status(400).json({ error: fromError(validation.error).toString() });
    }

    try {
      const restaurant = await storage.createRestaurant({
        ...validation.data,
        ownerId: req.user.id,
      });
      res.status(201).json(restaurant);
    } catch (error) {
      res.status(500).json({ error: "Failed to create restaurant" });
    }
  });

  app.patch("/api/restaurants/:id", async (req, res) => {
    if (!req.user) {
      return res.status(401).json({ error: "Not authenticated" });
    }

    try {
      const restaurant = await storage.getRestaurant(req.params.id);
      if (!restaurant) {
        return res.status(404).json({ error: "Restaurant not found" });
      }
      
      if (restaurant.ownerId !== req.user.id) {
        return res.status(403).json({ error: "Not authorized" });
      }

      const updated = await storage.updateRestaurant(req.params.id, req.body);
      res.json(updated);
    } catch (error) {
      res.status(500).json({ error: "Failed to update restaurant" });
    }
  });

  // Category routes
  app.get("/api/restaurants/:restaurantId/categories", async (req, res) => {
    try {
      const categories = await storage.getCategories(req.params.restaurantId);
      res.json(categories);
    } catch (error) {
      res.status(500).json({ error: "Failed to fetch categories" });
    }
  });

  app.post("/api/restaurants/:restaurantId/categories", async (req, res) => {
    if (!req.user) {
      return res.status(401).json({ error: "Not authenticated" });
    }

    const validation = insertCategorySchema.safeParse({
      ...req.body,
      restaurantId: req.params.restaurantId,
    });
    
    if (!validation.success) {
      return res.status(400).json({ error: fromError(validation.error).toString() });
    }

    try {
      const category = await storage.createCategory(validation.data);
      res.status(201).json(category);
    } catch (error) {
      res.status(500).json({ error: "Failed to create category" });
    }
  });

  app.delete("/api/categories/:id", async (req, res) => {
    if (!req.user) {
      return res.status(401).json({ error: "Not authenticated" });
    }

    try {
      await storage.deleteCategory(req.params.id);
      res.status(204).send();
    } catch (error) {
      res.status(500).json({ error: "Failed to delete category" });
    }
  });

  // Product routes
  app.get("/api/restaurants/:restaurantId/products", async (req, res) => {
    try {
      const products = await storage.getProducts(req.params.restaurantId);
      res.json(products);
    } catch (error) {
      res.status(500).json({ error: "Failed to fetch products" });
    }
  });

  app.get("/api/products/:id", async (req, res) => {
    try {
      const product = await storage.getProduct(req.params.id);
      if (!product) {
        return res.status(404).json({ error: "Product not found" });
      }
      res.json(product);
    } catch (error) {
      res.status(500).json({ error: "Failed to fetch product" });
    }
  });

  app.post("/api/restaurants/:restaurantId/products", async (req, res) => {
    if (!req.user) {
      return res.status(401).json({ error: "Not authenticated" });
    }

    const validation = insertProductSchema.safeParse({
      ...req.body,
      restaurantId: req.params.restaurantId,
    });
    
    if (!validation.success) {
      return res.status(400).json({ error: fromError(validation.error).toString() });
    }

    try {
      const product = await storage.createProduct(validation.data);
      res.status(201).json(product);
    } catch (error) {
      res.status(500).json({ error: "Failed to create product" });
    }
  });

  app.patch("/api/products/:id", async (req, res) => {
    if (!req.user) {
      return res.status(401).json({ error: "Not authenticated" });
    }

    const validation = updateProductSchema.safeParse(req.body);
    if (!validation.success) {
      return res.status(400).json({ error: fromError(validation.error).toString() });
    }

    try {
      const product = await storage.updateProduct(req.params.id, validation.data);
      if (!product) {
        return res.status(404).json({ error: "Product not found" });
      }
      res.json(product);
    } catch (error) {
      res.status(500).json({ error: "Failed to update product" });
    }
  });

  app.post("/api/products/:id/toggle", async (req, res) => {
    if (!req.user) {
      return res.status(401).json({ error: "Not authenticated" });
    }

    try {
      const product = await storage.toggleProductAvailability(req.params.id);
      if (!product) {
        return res.status(404).json({ error: "Product not found" });
      }
      res.json(product);
    } catch (error) {
      res.status(500).json({ error: "Failed to toggle product availability" });
    }
  });

  app.delete("/api/products/:id", async (req, res) => {
    if (!req.user) {
      return res.status(401).json({ error: "Not authenticated" });
    }

    try {
      await storage.deleteProduct(req.params.id);
      res.status(204).send();
    } catch (error) {
      res.status(500).json({ error: "Failed to delete product" });
    }
  });

  // Public menu route for QR code scanning
  app.get("/api/menu/:restaurantId", async (req, res) => {
    try {
      const restaurant = await storage.getRestaurant(req.params.restaurantId);
      if (!restaurant) {
        return res.status(404).json({ error: "Restaurant not found" });
      }

      const categories = await storage.getCategories(req.params.restaurantId);
      const products = await storage.getProducts(req.params.restaurantId);

      res.json({
        restaurant,
        categories,
        products,
      });
    } catch (error) {
      res.status(500).json({ error: "Failed to fetch menu" });
    }
  });

  return httpServer;
}

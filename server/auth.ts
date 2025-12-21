import { Request, Response, NextFunction } from "express";
import { storage } from "./storage";
import type { User } from "@shared/schema";

// Temporary mock auth middleware - in production would use sessions/JWT
export async function mockAuthMiddleware(req: Request, res: Response, next: NextFunction) {
  // For MVP, we'll create a demo user if one doesn't exist
  // In production, this would check session/JWT tokens
  
  const demoUsername = "demo@restaurant.com";
  let user = await storage.getUserByUsername(demoUsername);
  
  if (!user) {
    // Create a demo user for MVP
    user = await storage.createUser({
      username: demoUsername,
      password: "hashed_password_would_go_here",
    });
  }
  
  req.user = user;
  next();
}

export function requireAuth(req: Request, res: Response, next: NextFunction) {
  if (!req.user) {
    return res.status(401).json({ error: "Authentication required" });
  }
  next();
}

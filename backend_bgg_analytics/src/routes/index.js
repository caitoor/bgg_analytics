import healthRoutes from "./health.js";
import publishersRoutes from "./publishers.js";
import gamesRoutes from "./games.js";
import debugRoutes from "./debug.js";

/**
 * Register all API routes with the Express app
 * @param {import('express').Express} app - Express application instance
 */
export function registerRoutes(app) {
    // Health check routes
    app.use("/api/health", healthRoutes);
    
    // Publishers routes
    app.use("/api/publishers", publishersRoutes);
    
    // Games routes
    app.use("/api/games", gamesRoutes);
    
    // Debug routes
    app.use("/api/debug", debugRoutes);
}

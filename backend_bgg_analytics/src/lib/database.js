import Database from "better-sqlite3";
import fs from "fs";
import path from "path";

/**
 * Database connection and initialization
 */
class DatabaseManager {
    constructor() {
        this.db = null;
        this.dataDir = path.resolve(process.cwd(), "data");
        this.init();
    }

    /**
     * Initialize the database connection and schema
     */
    init() {
        // Ensure data directory exists
        if (!fs.existsSync(this.dataDir)) {
            fs.mkdirSync(this.dataDir, { recursive: true });
        }

        // Create database connection
        this.db = new Database(path.join(this.dataDir, "cache.sqlite"));

        // Set up database configuration and schema
        this.setupSchema();
    }

    /**
     * Set up database schema and configuration
     */
    setupSchema() {
        this.db.exec(`
            PRAGMA journal_mode = WAL;

            CREATE TABLE IF NOT EXISTS cache (
                key TEXT PRIMARY KEY,
                value_json TEXT NOT NULL,
                updated_at_ms INTEGER NOT NULL,
                ttl_ms INTEGER NOT NULL
            );

            CREATE INDEX IF NOT EXISTS idx_cache_updated ON cache(updated_at_ms);
        `);
    }

    /**
     * Get the database instance
     * @returns {Database} SQLite database instance
     */
    getDb() {
        if (!this.db) {
            throw new Error("Database not initialized");
        }
        return this.db;
    }

    /**
     * Close the database connection
     */
    close() {
        if (this.db) {
            this.db.close();
            this.db = null;
        }
    }
}

// Export singleton instance
export const databaseManager = new DatabaseManager();

// Export the database instance for backward compatibility
export const db = databaseManager.getDb();

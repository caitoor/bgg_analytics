import { getBggApiService } from "./bgg-api.js";
import { cacheManager } from "../lib/cache.js";
import { PUBLISHERS } from "../config/publishers.js";

/**
 * Game service for handling game-related business logic
 */
export class GameService {
    constructor(apiService = null, cache = cacheManager) {
        this.apiService = apiService || getBggApiService();
        this.cache = cache;
        this.batchSize = 20;
        this.cacheTtl = 24 * 60 * 60 * 1000; // 24 hours
    }

    /**
     * Get game details for a publisher
     * @param {string} publisherId - Publisher ID
     * @returns {Promise<Object>} Game details response
     */
    async getGameDetailsForPublisher(publisherId) {
        if (!publisherId || typeof publisherId !== "string") {
            throw new Error("Missing publisherId");
        }

        const publisher = PUBLISHERS.find((p) => p.id === publisherId);
        if (!publisher) {
            throw new Error("Unknown publisherId");
        }

        const ids = publisher.gameIdsSeed ?? [];
        if (!ids.length) {
            throw new Error(
                "No gameIdsSeed configured yet. Add some BGG game ids to publishers.js (gameIdsSeed) to start."
            );
        }

        // Cache key: publisher + seed hash-ish (join is fine for now)
        const cacheKey = `thingstats:${publisherId}:${ids.join(",")}`;
        const cached = this.cache.get(cacheKey);
        
        if (cached) {
            return { source: "cache", count: cached.length, games: cached };
        }

        // Fetch in batches to reduce requests
        const all = [];
        for (let i = 0; i < ids.length; i += this.batchSize) {
            const batch = ids.slice(i, i + this.batchSize);
            const part = await this.apiService.fetchThingStatsByIds(batch);
            all.push(...part);
        }

        // Cache for 24h
        this.cache.set(cacheKey, all, this.cacheTtl);

        return { source: "live", count: all.length, games: all };
    }

    /**
     * Get game statistics summary for a publisher
     * @param {string} publisherId - Publisher ID
     * @returns {Promise<Object>} Statistics summary
     */
    async getGameStatistics(publisherId) {
        const gameData = await this.getGameDetailsForPublisher(publisherId);
        const games = gameData.games;

        const stats = {
            totalGames: games.length,
            averageRating: 0,
            averageRank: 0,
            topRatedGames: [],
            yearDistribution: {},
            mechanicsDistribution: {}
        };

        if (games.length === 0) return stats;

        // Calculate averages
        const validRatings = games.filter(g => g.average !== null);
        const validRanks = games.filter(g => g.boardgameRank !== null);

        if (validRatings.length > 0) {
            stats.averageRating = validRatings.reduce((sum, g) => sum + g.average, 0) / validRatings.length;
        }

        if (validRanks.length > 0) {
            stats.averageRank = validRanks.reduce((sum, g) => sum + g.boardgameRank, 0) / validRanks.length;
        }

        // Top rated games
        stats.topRatedGames = games
            .filter(g => g.average !== null)
            .sort((a, b) => b.average - a.average)
            .slice(0, 10)
            .map(g => ({ id: g.id, name: g.name, rating: g.average }));

        // Year distribution
        games.forEach(game => {
            if (game.yearPublished) {
                stats.yearDistribution[game.yearPublished] = (stats.yearDistribution[game.yearPublished] || 0) + 1;
            }
        });

        // Mechanics distribution
        games.forEach(game => {
            game.mechanics.forEach(mechanic => {
                stats.mechanicsDistribution[mechanic] = (stats.mechanicsDistribution[mechanic] || 0) + 1;
            });
        });

        return stats;
    }

    /**
     * Search games by name or criteria
     * @param {string} publisherId - Publisher ID
     * @param {Object} criteria - Search criteria
     * @returns {Promise<Object[]>} Filtered games
     */
    async searchGames(publisherId, criteria) {
        const gameData = await this.getGameDetailsForPublisher(publisherId);
        let games = gameData.games;

        if (criteria.name) {
            const nameFilter = criteria.name.toLowerCase();
            games = games.filter(g => g.name.toLowerCase().includes(nameFilter));
        }

        if (criteria.minRating !== undefined) {
            games = games.filter(g => g.average !== null && g.average >= criteria.minRating);
        }

        if (criteria.maxRating !== undefined) {
            games = games.filter(g => g.average !== null && g.average <= criteria.maxRating);
        }

        if (criteria.yearPublished) {
            games = games.filter(g => g.yearPublished === criteria.yearPublished);
        }

        if (criteria.mechanics && criteria.mechanics.length > 0) {
            games = games.filter(g => 
                criteria.mechanics.some(mechanic => g.mechanics.includes(mechanic))
            );
        }

        return games;
    }
}

// Lazy singleton instance
let _gameService = null;

/**
 * Get or create the game service singleton
 * @returns {GameService} Game service instance
 */
export function getGameService() {
    if (!_gameService) {
        _gameService = new GameService();
    }
    return _gameService;
}

// Export singleton getter
export const gameService = {
    get getGameDetailsForPublisher() {
        return getGameService().getGameDetailsForPublisher.bind(getGameService());
    },
    get getGameStatistics() {
        return getGameService().getGameStatistics.bind(getGameService());
    },
    get searchGames() {
        return getGameService().searchGames.bind(getGameService());
    }
};

import { parseStringPromise } from "xml2js";
import { getBggHttpClient } from "../lib/http.js";

const XMLAPI2 = "https://boardgamegeek.com/xmlapi2";

/**
 * Utility function to convert string to number
 * @param {any} x - Value to convert
 * @returns {number|null} Number or null if conversion fails
 */
function toNum(x) {
    const n = Number(x);
    return Number.isFinite(n) ? n : null;
}

/**
 * BGG API service for fetching and parsing game data
 */
export class BggApiService {
    constructor(httpClient = null) {
        this.httpClient = httpClient || getBggHttpClient();
    }

    /**
     * Fetch thing statistics by IDs from BGG API
     * @param {number[]} ids - Array of BGG thing IDs
     * @returns {Promise<Object[]>} Array of parsed game objects
     */
    async fetchThingStatsByIds(ids) {
        const url = `${XMLAPI2}/thing`;
        const res = await this.httpClient.get(url, {
            params: {
                id: ids.join(","),
                type: "boardgame",
                stats: "1"
            }
        });

        const xml = String(res.data);
        const parsed = await parseStringPromise(xml, { explicitArray: true, mergeAttrs: true });

        const items = parsed?.items?.item ?? [];
        return items.map((it) => this.parseGameItem(it));
    }

    /**
     * Parse a single game item from BGG XML response
     * @param {Object} it - Raw game item from BGG API
     * @returns {Object} Parsed game object
     */
    parseGameItem(it) {
        const id = toNum(it.id);

        const nameNode =
            (it.name ?? []).find((n) => n.type === "primary") ??
            (it.name?.[0] ?? null);

        const stats = it.statistics?.[0]?.ratings?.[0] ?? {};
        const ranks = stats.ranks?.[0]?.rank ?? [];

        let boardgameRank = null;
        for (const r of ranks) {
            if (r.type === "subtype" && r.name === "boardgame") {
                boardgameRank = r.value && r.value !== "Not Ranked" ? toNum(r.value) : null;
            }
        }

        const mechanics = [];
        for (const l of it.link ?? []) {
            if (l.type === "boardgamemechanic" && l.value) mechanics.push(String(l.value));
        }

        return {
            id,
            name: nameNode?.value ?? `#${id}`,
            yearPublished: it.yearpublished?.[0]?.value ? toNum(it.yearpublished[0].value) : null,

            minPlayers: it.minplayers?.[0]?.value ? toNum(it.minplayers[0].value) : null,
            maxPlayers: it.maxplayers?.[0]?.value ? toNum(it.maxplayers[0].value) : null,
            minPlaytime: it.minplaytime?.[0]?.value ? toNum(it.minplaytime[0].value) : null,
            maxPlaytime: it.maxplaytime?.[0]?.value ? toNum(it.maxplaytime[0].value) : null,
            minAge: it.minage?.[0]?.value ? toNum(it.minage[0].value) : null,

            average: stats.average?.[0]?.value ? Number(stats.average[0].value) : null,
            usersRated: stats.usersrated?.[0]?.value ? toNum(stats.usersrated[0].value) : null,

            averageWeight: stats.averageweight?.[0]?.value ? Number(stats.averageweight[0].value) : null,
            numWeights: stats.numweights?.[0]?.value ? toNum(stats.numweights[0].value) : null,

            boardgameRank,
            mechanics
        };
    }

    /**
     * Test BGG API connectivity
     * @returns {Promise<Object>} Test result object
     */
    async testConnection() {
        try {
            const r = await this.httpClient.get(`${XMLAPI2}/thing`, {
                params: { id: "174430", stats: "1", type: "boardgame" } // Gloomhaven (stable id)
            });

            return {
                ok: true,
                status: r.status,
                head: String(r.data).slice(0, 200)
            };
        } catch (e) {
            return { ok: false, error: e.message };
        }
    }
}

// Lazy singleton instance
let _bggApiService = null;

/**
 * Get or create the BGG API service singleton
 * @returns {BggApiService} BGG API service instance
 */
export function getBggApiService() {
    if (!_bggApiService) {
        _bggApiService = new BggApiService();
    }
    return _bggApiService;
}

// Export singleton getter
export const bggApiService = {
    get fetchThingStatsByIds() {
        return getBggApiService().fetchThingStatsByIds.bind(getBggApiService());
    },
    get testConnection() {
        return getBggApiService().testConnection.bind(getBggApiService());
    }
};

// Export the original function for backward compatibility
export async function fetchThingStatsByIds(ids) {
    return getBggApiService().fetchThingStatsByIds(ids);
}

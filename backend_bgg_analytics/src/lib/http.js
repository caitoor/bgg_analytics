import axios from "axios";
import Bottleneck from "bottleneck";

/**
 * Rate limiter for BGG API requests
 */
const limiter = new Bottleneck({
    maxConcurrent: 1,
    minTime: 6000
});

/**
 * Sleep utility function
 * @param {number} ms - Milliseconds to sleep
 */
function sleep(ms) {
    return new Promise((r) => setTimeout(r, ms));
}

/**
 * Calculate exponential backoff with jitter
 * @param {number} attempt - Current attempt number
 * @returns {number} Backoff time in milliseconds
 */
function backoffMs(attempt) {
    const base = Math.min(30000, 1000 * 2 ** attempt);
    const jitter = Math.floor(Math.random() * 400);
    return base + jitter;
}

/**
 * HTTP client for BGG API with rate limiting and retries
 */
export class BggHttpClient {
    constructor(token = null) {
        this.token = token || process.env.BGG_BEARER_TOKEN;
        
        if (!this.token) {
            throw new Error("Missing BGG_BEARER_TOKEN in .env");
        }
    }

    /**
     * Make a GET request to BGG API with retries and rate limiting
     * @param {string} url - The URL to request
     * @param {Object} options - Request options
     * @returns {Promise<Object>} Axios response object
     */
    async get(url, { params = {}, headers = {}, maxRetries = 6 } = {}) {
        return limiter.schedule(async () => {
            for (let attempt = 0; attempt <= maxRetries; attempt++) {
                const res = await axios.get(url, {
                    params,
                    headers: {
                        "User-Agent": "bgg_analytics/0.1 (server-side)",
                        "Accept": "application/xml,text/xml,*/*",
                        "Authorization": `Bearer ${this.token}`,
                        ...headers
                    },
                    timeout: 30000,
                    validateStatus: () => true
                });

                if (res.status === 401) {
                    throw new Error("BGG 401 Unauthorized. Token missing/invalid or header wrong (must be 'Bearer ...').");
                }

                // BGG can return 202 (queued) and also 500/503 when busy
                if (res.status === 202 || res.status === 429 || res.status === 500 || res.status === 503) {
                    await sleep(backoffMs(attempt));
                    continue;
                }

                if (res.status < 200 || res.status >= 300) {
                    throw new Error(`BGG HTTP ${res.status}`);
                }

                return res;
            }

            throw new Error("BGG request failed after retries");
        });
    }
}

// Lazy singleton instance
let _bggHttpClient = null;

/**
 * Get or create the BGG HTTP client singleton
 * @returns {BggHttpClient} BGG HTTP client instance
 */
export function getBggHttpClient() {
    if (!_bggHttpClient) {
        _bggHttpClient = new BggHttpClient();
    }
    return _bggHttpClient;
}

// Export the original function for backward compatibility
export async function bggGet(url, options = {}) {
    return getBggHttpClient().get(url, options);
}

// Export client property that lazily creates the instance
export const bggHttpClient = {
    get() {
        return getBggHttpClient().get(...arguments);
    }
};

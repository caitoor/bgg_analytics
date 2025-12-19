import axios from "axios";
import Bottleneck from "bottleneck";

const limiter = new Bottleneck({
    maxConcurrent: 1,
    minTime: 6000
});

function sleep(ms) {
    return new Promise((r) => setTimeout(r, ms));
}

function backoffMs(attempt) {
    const base = Math.min(30000, 1000 * 2 ** attempt);
    const jitter = Math.floor(Math.random() * 400);
    return base + jitter;
}

export async function bggGet(url, { params = {}, headers = {}, maxRetries = 6 } = {}) {
    const token = process.env.BGG_BEARER_TOKEN || "";

    if (!token) {
        throw new Error("Missing BGG_BEARER_TOKEN in .env");
    }

    return limiter.schedule(async () => {
        for (let attempt = 0; attempt <= maxRetries; attempt++) {
            const res = await axios.get(url, {
                params,
                headers: {
                    "User-Agent": "bgg_analytics/0.1 (server-side)",
                    "Accept": "application/xml,text/xml,*/*",
                    // IMPORTANT: capital B in Bearer :contentReference[oaicite:3]{index=3}
                    "Authorization": `Bearer ${token}`,
                    ...headers
                },
                timeout: 30000,
                validateStatus: () => true
            });

            if (res.status === 401) {
                throw new Error("BGG 401 Unauthorized. Token missing/invalid or header wrong (must be 'Bearer ...').");
            }

            // BGG can return 202 (queued) and also 500/503 when busy :contentReference[oaicite:4]{index=4}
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

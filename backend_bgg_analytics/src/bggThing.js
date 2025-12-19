import { parseStringPromise } from "xml2js";
import { bggGet } from "./bggHttp.js";

const XMLAPI2 = "https://boardgamegeek.com/xmlapi2";

function toNum(x) {
    const n = Number(x);
    return Number.isFinite(n) ? n : null;
}

export async function fetchThingStatsByIds(ids) {
    const url = `${XMLAPI2}/thing`;
    const res = await bggGet(url, {
        params: {
            id: ids.join(","),
            type: "boardgame",
            stats: "1"
        }
    });

    const xml = String(res.data);
    const parsed = await parseStringPromise(xml, { explicitArray: true, mergeAttrs: true });

    const items = parsed?.items?.item ?? [];
    return items.map((it) => {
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
    });
}

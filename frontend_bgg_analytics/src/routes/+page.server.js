export async function load({ fetch }) {
    const health = await fetch("http://localhost:5179/api/health").then((r) => r.json());
    const pubs = await fetch("http://localhost:5179/api/publishers").then((r) => r.json());

    return {
        health,
        publishers: pubs.publishers
    };
}

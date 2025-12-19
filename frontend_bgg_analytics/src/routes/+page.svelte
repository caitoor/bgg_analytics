<script>
    export let data;
</script>

<main>
    <h1>BGG Analytics</h1>

    <h2>Backend health</h2>
    <div class="panel">
        <pre>{JSON.stringify(data.health, null, 2)}</pre>
    </div>

    <h2>Publishers</h2>
    <div class="panel publisher-list">
        {#each data.publishers as p}
            <div class="publisher-item">
                <strong>{p.label}</strong>
                <span>BGG ID: {p.bggPublisherId}</span>
            </div>
        {/each}
    </div>
</main>

const BASE_URL = "http://localhost:3000";

function sleep(ms: number) {
    return new Promise(resolve => setTimeout(resolve, ms));
}
async function api(
    url: string,
    options?: RequestInit
) {
    const start = Date.now();
    const res = await fetch(
        BASE_URL + url,
        options
    );

    const time = Date.now() - start;
    let body;
    try {
        body = await res.json();
    }
    catch {
        body = {};
    }

    return {
        status: res.status,
        body,
        time
    };

}

async function reset() {
    await api("/cache", {
        method: "DELETE"
    });
    console.log("Wait the testing is performing some operations...");
    await sleep(11000);
}

async function testAll() {
    console.log("\n=== TEST 1: Coalescing ===");
    await reset();
    const start = Date.now();
    const results = await Promise.all([
        api("/users/2"),
        api("/users/2"),
        api("/users/2"),
        api("/users/2"),
        api("/users/2"),
    ]);

    const time = Date.now() - start;

    console.log(results.map(r => r.status));
    console.log("Time:", time);

    console.log(
        time < 400
            ? "✅ Coalescing working"
            : "❌ Failed"
    );

    console.log("\n=== TEST 2: Cache Hit ===");
    await sleep(1000);
    const cache = await api("/users/2");
    console.log(cache.body);
    console.log(cache.time);
    console.log(
        cache.time < 100
            ? "✅ Cache working"
            : "❌ Cache failed"
    );

    console.log("\n=== TEST 3: Queue Parallel ===");
    await reset();
    const qStart = Date.now();
    const queue = await Promise.all([
        api("/users/1"),
        api("/users/2"),
        api("/users/3")
    ]);
    const qTime = Date.now() - qStart;
    console.log(queue.map(r => r.body));
    console.log(qTime);
    console.log(
        qTime < 500
            ? "✅ Queue working"
            : "❌ Failed"
    );

    console.log("\n=== TEST 4: Invalid ID ===");
    await reset();
    const invalid = await api("/users/abc");
    console.log(invalid.body);
    console.log(
        invalid.status === 400
            ? "✅ Params validation working"
            : "❌ Failed"
    );
    console.log("\n=== TEST 5: User Not Found ===");
    await reset();
    const notFound = await api("/users/999");
    console.log(notFound.body);
    console.log(
        notFound.status === 404
            ? "✅ 404 working"
            : "❌ Failed"
    );

    console.log("\n=== TEST 6: Created User Cache ===");
    const createdCache = await api("/users/50");
    console.log(createdCache.body);
    console.log(
        createdCache.time < 100
            ? "✅ New user cached"
            : "❌ Cache failed"
    );

    console.log("\n=== TEST 7: Cache Clear ===");
    const clear = await api(
        "/cache",
        {
            method: "DELETE"
        }
    );
    console.log(clear.body);
    console.log(
        clear.status === 200
            ? "✅ Cache clear working"
            : "❌ Failed"
    );
    console.log("\n=== TEST 8: Rate Limiter ===");

    await sleep(11000);
    let statuses: number[] = [];

    for (let i = 0; i < 6; i++) {
        const r = await api("/users/1");
        statuses.push(r.status);
    }
    console.log(statuses);

    console.log(
        statuses.includes(429)
            ? "✅ Rate limiter working"
            : "❌ Failed"
    );

    console.log("\n=== TEST 9: Stats ===");
    const stats = await api("/cache-status");
    console.log(stats.body);
    console.log(
        stats.status === 200
            ? "✅ Stats working"
            : "❌ Failed"
    );
    console.log("\n======== DONE ========");
}

testAll()
    .catch(console.error);
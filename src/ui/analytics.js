// src/lib/analytics.js


export async function logEventSafe(evt) {
    try {
        const { analyticsEnabled, events } = await chrome.storage.local.get(["analyticsEnabled", "events"]);
        if (analyticsEnabled) {
            const updatedEvents = events ? [...events, evt] : [evt];
            await chrome.storage.local.set({ events: updatedEvents });
        }
    } catch (e) {
        console.error("Failed to log event:", e);
    }
}

export function aggregate(events) {
    if (!events || events.length === 0) {
        return {
            total: 0,
            ok: 0,
            successRate: 0,
            avgLatency: 0,
            byAction: {},
            byMode: {},
            byDomain: {},
            byHour: {},
            errors: {}
        };
    }

    const metrics = {
        total: events.length,
        ok: 0,
        successRate: 0,
        avgLatency: 0,
        byAction: {},
        byMode: {},
        byDomain: {},
        byHour: {},
        errors: {}
    };

    let totalLatency = 0;

    events.forEach(event => {
        // Aggregate success and latency
        if (event.status === "ok") {
            metrics.ok++;
            totalLatency += event.latencyMs;
        } else if (event.status === "error") {
            // Aggregate errors by code
            metrics.errors[event.errorCode] = (metrics.errors[event.errorCode] || 0) + 1;
        }

        // Aggregate by action
        metrics.byAction[event.action] = (metrics.byAction[event.action] || 0) + 1;

        // Aggregate by mode
        metrics.byMode[event.mode] = (metrics.byMode[event.mode] || 0) + 1;

        // Aggregate by domain
        if (event.domain) {
            metrics.byDomain[event.domain] = (metrics.byDomain[event.domain] || 0) + 1;
        }
        
        // Aggregate by hour
        const hour = new Date(event.ts).getHours();
        metrics.byHour[hour] = (metrics.byHour[hour] || 0) + 1;
    });

    // Calculate success rate and average latency
    metrics.successRate = metrics.total > 0 ? (metrics.ok / metrics.total) * 100 : 0;
    metrics.avgLatency = metrics.ok > 0 ? totalLatency / metrics.ok : 0;

    return metrics;
}
// Add this function to your src/ui/analytics.js file
async function seedMockData() {
    const events = [];
    const actions = ["EXPLAIN_SELECTION", "SUMMARIZE_SELECTION", "EXPLAIN_PAGE"];
    const modes = ["local", "cloud"];
    const domains = ["example.com", "google.com", "github.com", "wikipedia.org", "medium.com"];

    for (let i = 0; i < 30; i++) {
        const status = Math.random() < 0.8 ? "ok" : "error";
        const errorCode = status === "error" ? (Math.random() < 0.5 ? "NETWORK" : "OTHER") : null;
        
        events.push({
            ts: Date.now() - (Math.floor(Math.random() * 3600000)), // up to 1 hour ago
            action: actions[Math.floor(Math.random() * actions.length)],
            mode: modes[Math.floor(Math.random() * modes.length)],
            domain: domains[Math.floor(Math.random() * domains.length)],
            selectionChars: Math.random() < 0.5 ? Math.floor(Math.random() * 2000) : 0,
            inputChars: Math.floor(Math.random() * 8000),
            latencyMs: Math.floor(Math.random() * 5000) + 100,
            status: status,
            errorCode: errorCode
        });
    }

    await chrome.storage.local.set({ events: events, analyticsEnabled: true });
    console.log("Mock data seeded successfully.");
}
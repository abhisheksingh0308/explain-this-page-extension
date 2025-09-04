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

export function sleep(ms) {
    return new Promise(function (resolve) { setTimeout(resolve, ms); });
}

export function pad(n) { return n < 10 ? "0" + n : String(n); }

export function randInt(n) { return Math.floor(Math.random() * n); }

export function pick(list) { return list[randInt(list.length)]; }

export function shuffled(list) {
    const copy = list.slice();
    for (let i = copy.length - 1; i > 0; i--) {
        const j = randInt(i + 1);
        const t = copy[i]; copy[i] = copy[j]; copy[j] = t;
    }
    return copy;
}

export function escapeHtml(value) {
    return String(value)
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;")
        .replace(/'/g, "&#39;");
}


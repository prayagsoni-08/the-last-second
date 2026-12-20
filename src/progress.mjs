export const TOTAL = 10, FINAL = 11;

export const SAVE_KEY = "lastSecond.save.v1";

export function emptySave() {
    return {
        name: "",
        gender: "",
        introSeen: false,
        twistSeen: false,
        levels: {},        // cleared: { time, missed? }
        spent: {},         // seconds already spent on a level not yet cleared
        finalDone: false,
        finalAccuracy: null,
        scoreSaved: false,
        submissionId: null
    };
}

export function loadSave() {

    try {
        const raw = localStorage.getItem(SAVE_KEY);

        if (!raw) return null;

        const data = JSON.parse(raw);

        if (!data || typeof data.name !== "string" || data.name === "") {
            return null;
        }

        const merged = Object.assign(emptySave(), data);

        // Older saves: the final test needs all ten challenges now
        for (let n = 1; n <= TOTAL; n++) {
            if (!merged.levels[n]) { merged.finalDone = false; merged.twistSeen = false; }
        }

        return merged;

    } catch (error) {
        return null;
    }
}

export function writeSave(save) {

    try {
        if (save) localStorage.setItem(SAVE_KEY, JSON.stringify(save));
    } catch (error) { /* storage blocked: the game still works */ }
}

export function clearSave() {

    try { localStorage.removeItem(SAVE_KEY); } catch (error) { /* ignore */ }
}

export function isCleared(save, n) { return !!(save && save.levels[n]); }

export function isUnlocked(save, n) { return n === 1 || isCleared(save, n - 1); }

export function clearedCount(save) {

    let count = 0;

    for (let n = 1; n <= TOTAL; n++) {
        if (isCleared(save, n)) count++;
    }

    return count;
}

export function allChallengesCleared(save) { return clearedCount(save) === TOTAL; }

export function totalTime(save) {

    let sum = 0;

    for (let n = 1; n <= TOTAL; n++) {
        if (isCleared(save, n)) sum += save.levels[n].time;
    }

    return sum;
}

export function totalMissed(save) {
    return isCleared(save, 4) ? (save.levels[4].missed || 0) : 0;
}

// Continue opens challenges 1–10, 11 = final, 0 = all done
export function nextTarget(save) {

    for (let n = 1; n <= TOTAL; n++) {
        if (!isCleared(save, n)) return n;
    }

    return save.finalDone ? 0 : FINAL;
}


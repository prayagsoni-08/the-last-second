export function isValidScore(row) {
    return typeof row.name === "string" && row.name === row.name.trim() &&
        row.name.length > 0 && row.name.length <= 20 &&
        ["BOY", "GIRL"].includes(row.gender) &&
        Number.isFinite(row.total_time) && row.total_time > 0 &&
        Number.isFinite(row.accuracy) && row.accuracy >= 0 && row.accuracy <= 0.05 &&
        Number.isInteger(row.missed) && row.missed >= 0 && row.missed <= 40;
}

export function createLeaderboardService({ client, getSave, allCleared, getTotalTime, persist, cryptoProvider = globalThis.crypto }) {
    const submissionsInFlight = new WeakSet();

    async function submit() {
        const attempt = getSave();
        if (!attempt || !attempt.finalDone || !allCleared() ||
            attempt.scoreSaved || submissionsInFlight.has(attempt)) return;

        const row = {
            name: attempt.name.trim(),
            gender: String(attempt.gender).toUpperCase(),
            total_time: Number(getTotalTime().toFixed(2)),
            accuracy: attempt.finalAccuracy,
            missed: attempt.levels[4]?.missed
        };
        if (!isValidScore(row)) {
            console.warn("Leaderboard not submitted: invalid or incomplete score.");
            return;
        }

        // Persist a stable ID before sending so a network retry cannot create another row.
        if (!attempt.submissionId) {
            if (typeof cryptoProvider?.randomUUID !== "function") {
                console.warn("Leaderboard submission requires a secure browser context.");
                return;
            }
            attempt.submissionId = cryptoProvider?.randomUUID();
            persist();
        }
        row.id = attempt.submissionId;
        const submissionId = row.id;
        submissionsInFlight.add(attempt);

        try {
            let result = await client.from("leaderboard").insert(row);
            if (result.error?.code === "23505") {
                // A prior attempt may have reached the server even if the browser lost the response.
                const existing = await client.from("leaderboard")
                    .select("name, gender, total_time, accuracy, missed")
                    .eq("id", submissionId).maybeSingle();
                if (!existing.error && existing.data &&
                    existing.data.name === row.name && existing.data.gender === row.gender &&
                    Number(existing.data.total_time) === row.total_time &&
                    Number(existing.data.accuracy) === row.accuracy &&
                    Number(existing.data.missed) === row.missed && existing.data.missed !== null) {
                    result = { error: null };
                }
            }
            if (result.error) {
                console.error("LEADERBOARD SAVE ERROR:", result.error);
                return;
            }
            // The player may have reset or switched profiles while the request was running.
            if (getSave() === attempt && attempt.submissionId === submissionId) {
                attempt.scoreSaved = true;
                persist();
            }
        } catch (error) {
            console.error("LEADERBOARD SAVE ERROR:", error);
        } finally {
            submissionsInFlight.delete(attempt);
        }
    }

    async function listScores() {
        // Fewest misses first, then fastest, then most accurate
        let result = await client
            .from("leaderboard")
            .select("name, gender, total_time, accuracy, missed")
            .order("missed", { ascending: true, nullsFirst: false })
            .order("total_time", { ascending: true })
            .order("accuracy", { ascending: true })
            .limit(100);

        // Compatibility for an older deployment only; do not hide unrelated errors.
        if (result.error && ["42703", "PGRST204"].includes(result.error.code)) {

            result = await client
                .from("leaderboard")
                .select("name, gender, total_time, accuracy")
                .order("total_time", { ascending: true })
                .order("accuracy", { ascending: true })
                .limit(100);
        }

        return result;
    }

    return { submit, listScores };
}

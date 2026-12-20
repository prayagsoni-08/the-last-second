import { sleep, pad, randInt, pick, shuffled, escapeHtml } from "./game-utils.mjs";
import { DOOR_PUZZLES, memoryQuestions, wordQuestions, observationQuestions, logicQuestions, patternQuestions } from "./game-data.mjs";

// Challenge mechanics receive the lifecycle and UI callbacks from the controller.
export function createChallenges(engine) {
    const { $, openLevels, startClock, pauseClock, startLive, completeLevel, runCountdown } = engine;

    // CHALLENGE 1: ROBOTS
    // Robots appear one at a time. Shoot each before it vanishes.
    // Miss one and the challenge starts again (the clock keeps running).
    // =====================================================

    const ROBOTS_TOTAL = 10;
    const ROBOT_WAVES = 3;

    function spawnRobot(arena, visibleMs) {

        return new Promise(function (resolve) {

            const robot = document.createElement("button");

            robot.type = "button";
            robot.className = "robot";
            robot.setAttribute("aria-label", "Robot");
            robot.textContent = "\u{1F916}";
            robot.style.left = (10 + randInt(80)) + "%";
            robot.style.top = (14 + randInt(72)) + "%";

            let finished = false;

            const timeout = setTimeout(function () {

                if (finished) return;

                finished = true;

                robot.classList.add("escaped");

                setTimeout(function () { robot.remove(); }, 260);

                resolve(false);

            }, visibleMs);

            robot.addEventListener("click", function () {

                if (finished) return;

                finished = true;

                clearTimeout(timeout);

                robot.classList.add("shot");

                setTimeout(function () { robot.remove(); }, 240);

                resolve(true);
            });

            arena.appendChild(robot);
        });
    }

    async function robotsAttempt(id, arena, stat, wave) {

        arena.innerHTML = "";

        const tag = "WAVE " + (wave + 1) + " / " + ROBOT_WAVES + " \u00b7 ";

        stat.textContent = tag + "SHOT 0 / " + ROBOTS_TOTAL;

        await runCountdown(id, arena);

        if (id !== engine.runId) return false;

        startClock();

        for (let i = 0; i < ROBOTS_TOTAL; i++) {

            const visible = Math.max(650, 1450 - i * 55 - wave * 170);

            const hit = await spawnRobot(arena, visible);

            if (id !== engine.runId) return false;

            if (!hit) return false;

            stat.textContent = tag + "SHOT " + (i + 1) + " / " + ROBOTS_TOTAL;

            await sleep(Math.max(150, 420 - i * 20 - wave * 40));

            if (id !== engine.runId) return false;
        }

        return true;
    }

    function startRobots() {

        const id = engine.runId;

        const arena = $("robots-arena");
        const message = $("robots-message");
        const stat = $("robots-stat");

        message.textContent = "Shoot every robot before it disappears.";

        startLive("robots-time");

        engine.activeCleanup = function () { arena.innerHTML = ""; };

        (async function loop() {

            let wave = 0;

            while (id === engine.runId) {

                const ok = await robotsAttempt(id, arena, stat, wave);

                if (id !== engine.runId) return;

                pauseClock();

                if (ok) {

                    wave++;

                    if (wave >= ROBOT_WAVES) {
                        completeLevel(1);
                        return;
                    }

                    message.textContent = "WAVE CLEARED.";

                    await nextRound($("robots-screen").querySelector(".challenge-container"));

                    if (id !== engine.runId) return;

                    message.textContent = "Shoot every robot before it disappears.";

                    continue;
                }

                wave = 0;

                message.textContent = "A ROBOT GOT AWAY.";

                arena.classList.add("failed");

                await sleep(900);

                arena.classList.remove("failed");

                if (await askRetry("A ROBOT GOT AWAY.") === "board") { openLevels(); return; }

                if (id !== engine.runId) return;

                message.textContent = "Shoot every robot before it disappears.";
            }

        })();
    }

    // =====================================================
    // CHALLENGE 2: CARDS
    // One card is shown, then shuffled with the others. Find it.
    // =====================================================

    const CARD_SYMBOLS = ["\u2660", "\u2665", "\u2666", "\u2663", "\u2605",
        "\u263E", "\u2600", "\u2726", "\u2691", "\u265E"];

    const RED_SYMBOLS = ["\u2665", "\u2666", "\u2605"];

    function buildCards(row, symbols) {

        row.innerHTML = "";

        return symbols.map(function (symbol, index) {

            const card = document.createElement("button");

            card.type = "button";
            card.className = "card" + (RED_SYMBOLS.indexOf(symbol) !== -1 ? " red" : "");
            card.dataset.id = String(index);
            card.setAttribute("aria-label", "Card");
            card.style.setProperty("--slot", String(index));
            card.innerHTML =
                '<span class="card-inner">' +
                '<span class="card-back"></span>' +
                '<span class="card-face">' + symbol + '</span>' +
                '</span>';

            row.appendChild(card);

            return card;
        });
    }

    async function cardsAttempt(id) {

        const row = $("cards-row");
        const message = $("cards-message");

        const symbols = shuffled(CARD_SYMBOLS).slice(0, 5);

        const cards = buildCards(row, symbols);

        const order = [0, 1, 2, 3, 4];          // order[slot] = card index

        const target = randInt(5);

        row.classList.add("locked");

        row.style.setProperty("--swap", "0.4s");

        message.textContent = "Remember this card.";

        await sleep(600);

        if (id !== engine.runId) return null;

        cards[target].classList.add("flipped");

        await sleep(2600);

        if (id !== engine.runId) return null;

        cards[target].classList.remove("flipped");

        await sleep(650);

        if (id !== engine.runId) return null;

        message.textContent = "Watch closely...";

        for (let k = 0; k < 14; k++) {

            const ms = Math.max(170, Math.round(430 - k * 22));

            row.style.setProperty("--swap", ms + "ms");

            const a = randInt(5);

            let b = randInt(5);

            while (b === a) b = randInt(5);

            const t = order[a]; order[a] = order[b]; order[b] = t;

            for (let slot = 0; slot < 5; slot++) {
                cards[order[slot]].style.setProperty("--slot", String(slot));
            }

            await sleep(ms + 70);

            if (id !== engine.runId) return null;
        }

        message.textContent = "Which one was it?";

        row.classList.remove("locked");

        startClock();

        const chosen = await new Promise(function (resolve) {

            row.onclick = function (event) {

                const card = event.target.closest(".card");

                if (!card || row.classList.contains("locked")) return;

                row.classList.add("locked");

                resolve(Number(card.dataset.id));
            };
        });

        if (id !== engine.runId) return null;

        cards[chosen].classList.add("flipped");

        if (chosen !== target) cards[target].classList.add("flipped", "reveal");

        pauseClock();

        await sleep(1200);

        return chosen === target;
    }

    function startCards() {

        const id = engine.runId;

        const message = $("cards-message");
        const stat = $("cards-stat");

        startLive("cards-time");

        engine.activeCleanup = function () {
            $("cards-row").onclick = null;
            $("cards-row").innerHTML = "";
        };

        (async function loop() {

            let attempt = 0;
            let solved = 0;

            while (id === engine.runId) {

                attempt++;

                stat.textContent = "ROUND " + (solved + 1) + " / 4";

                const ok = await cardsAttempt(id);

                if (id !== engine.runId || ok === null) return;

                if (ok) {

                    solved++;

                    if (solved >= 4) {
                        completeLevel(2);
                        return;
                    }

                    message.textContent = "FOUND IT.";

                    await nextRound($("cards-screen").querySelector(".challenge-container"));

                    if (id !== engine.runId) return;

                    continue;
                }

                solved = 0;

                message.textContent = "WRONG CARD.";

                await sleep(700);

                if (await askRetry("WRONG CARD.") === "board") { openLevels(); return; }

                if (id !== engine.runId) return;
            }

        })();
    }

    // =====================================================
    // CHALLENGE 3: PATTERN LOCK (3 x 3 dots, like a phone)
    // =====================================================

    const LOCK_POS = [17, 50, 83];       // dot centres, in percent
    const LOCK_LENGTHS = [4, 5, 6];
    const LOCK_SECONDS = 9;

    function lockMidpoint(a, b) {

        const ar = Math.floor(a / 3), ac = a % 3;
        const br = Math.floor(b / 3), bc = b % 3;

        const dr = Math.abs(ar - br);
        const dc = Math.abs(ac - bc);

        if ((dr === 0 || dr === 2) && (dc === 0 || dc === 2) && (dr + dc > 0)) {
            return ((ar + br) / 2) * 3 + (ac + bc) / 2;
        }

        return null;
    }

    // A random pattern where no jump passes over an unused dot,
    // so the pattern is never ambiguous
    function generatePattern(length) {

        while (true) {

            const sequence = [randInt(9)];

            while (sequence.length < length) {

                const last = sequence[sequence.length - 1];

                const options = [];

                for (let d = 0; d < 9; d++) {

                    if (sequence.indexOf(d) !== -1) continue;

                    const mid = lockMidpoint(last, d);

                    if (mid !== null && sequence.indexOf(mid) === -1) continue;

                    options.push(d);
                }

                if (options.length === 0) break;

                sequence.push(pick(options));
            }

            if (sequence.length === length) return sequence;
        }
    }

    function startLock() {

        const id = engine.runId;

        const pad = $("lock-pad");
        const message = $("lock-message");
        const stat = $("lock-stat");
        const bar = $("lock-bar").firstElementChild;

        // build the pad
        let html = '<svg class="lock-lines" viewBox="0 0 100 100">' +
            '<polyline class="lock-line" points=""></polyline>' +
            '<line class="lock-live" x1="0" y1="0" x2="0" y2="0"></line></svg>';

        for (let i = 0; i < 9; i++) {
            html += '<span class="lock-dot" data-dot="' + i + '" style="left:' +
                LOCK_POS[i % 3] + '%;top:' + LOCK_POS[Math.floor(i / 3)] +
                '%"><b></b></span>';
        }

        pad.innerHTML = html;

        const dots = Array.from(pad.querySelectorAll(".lock-dot"));
        const polyline = pad.querySelector(".lock-line");
        const live = pad.querySelector(".lock-live");

        let expected = [];
        let lockRound = 0;
        let path = [];
        let accepting = false;
        let dragging = false;
        let lastPoint = null;
        let finish = null;

        function center(i) {
            return { x: LOCK_POS[i % 3], y: LOCK_POS[Math.floor(i / 3)] };
        }

        function drawLine(list) {
            polyline.setAttribute("points", list.map(function (i) {
                const c = center(i);
                return c.x + "," + c.y;
            }).join(" "));
        }

        function clearDraw() {

            path = [];

            drawLine([]);

            live.setAttribute("x2", "0");
            live.setAttribute("y2", "0");
            live.setAttribute("x1", "0");
            live.setAttribute("y1", "0");

            dots.forEach(function (dot) {
                dot.classList.remove("on", "show", "good", "bad");
                dot.firstElementChild.textContent = "";
            });
        }

        function render() {

            dots.forEach(function (dot, i) {
                dot.classList.toggle("on", path.indexOf(i) !== -1);
            });

            drawLine(path);
        }

        function toPoint(event) {

            const rect = pad.getBoundingClientRect();

            return {
                x: (event.clientX - rect.left) / rect.width * 100,
                y: (event.clientY - rect.top) / rect.height * 100
            };
        }

        function dotAt(x, y) {

            for (let i = 0; i < 9; i++) {

                const c = center(i);

                if (Math.hypot(x - c.x, y - c.y) <= 12) return i;
            }

            return -1;
        }

        function addDot(d) {

            if (path.length > 0) {

                const mid = lockMidpoint(path[path.length - 1], d);

                if (mid !== null && path.indexOf(mid) === -1) path.push(mid);
            }

            path.push(d);

            render();

            if (path.length >= expected.length && finish) {
                finish(path.join(",") === expected.join(",") ? "ok" : "bad");
            }
        }

        function sample(from, to) {

            const distance = Math.hypot(to.x - from.x, to.y - from.y);

            const steps = Math.max(1, Math.ceil(distance / 3));

            for (let s = 0; s <= steps; s++) {

                if (!accepting) return;

                const x = from.x + (to.x - from.x) * s / steps;
                const y = from.y + (to.y - from.y) * s / steps;

                const d = dotAt(x, y);

                if (d !== -1 && path.indexOf(d) === -1) addDot(d);
            }
        }

        pad.onpointerdown = function (event) {

            if (!accepting) return;

            event.preventDefault();

            try { pad.setPointerCapture(event.pointerId); } catch (error) { /* ignore */ }

            dragging = true;

            lastPoint = toPoint(event);

            sample(lastPoint, lastPoint);
        };

        pad.onpointermove = function (event) {

            if (!accepting || !dragging) return;

            const point = toPoint(event);

            sample(lastPoint, point);

            lastPoint = point;

            if (path.length > 0) {

                const c = center(path[path.length - 1]);

                live.setAttribute("x1", c.x);
                live.setAttribute("y1", c.y);
                live.setAttribute("x2", point.x);
                live.setAttribute("y2", point.y);
            }
        };

        function endDrag() {

            dragging = false;

            live.setAttribute("x2", live.getAttribute("x1"));
            live.setAttribute("y2", live.getAttribute("y1"));
        }

        pad.onpointerup = endDrag;
        pad.onpointercancel = endDrag;

        $("lock-clear").onclick = function () {

            if (!accepting) return;

            path = [];

            render();
        };

        startLive("lock-time");

        let barTimer = null;

        engine.activeCleanup = function () {

            accepting = false;

            clearTimeout(barTimer);

            pad.onpointerdown = null;
            pad.onpointermove = null;
            pad.onpointerup = null;
            pad.onpointercancel = null;

            $("lock-clear").onclick = null;

            pad.innerHTML = "";
        };

        function resetBar() {
            $("lock-bar").classList.add("is-hidden");
            bar.style.transition = "none";
            bar.style.width = "100%";
        }

        async function attempt() {

            expected = generatePattern(LOCK_LENGTHS[lockRound]);

            clearDraw();

            resetBar();

            message.textContent = "Watch the pattern.";

            await sleep(700);

            if (id !== engine.runId) return null;

            // show the pattern one dot at a time
            for (let k = 0; k < expected.length; k++) {

                dots[expected[k]].classList.add("show");
                dots[expected[k]].firstElementChild.textContent = String(k + 1);

                drawLine(expected.slice(0, k + 1));

                await sleep(560);

                if (id !== engine.runId) return null;
            }

            await sleep(1000);

            if (id !== engine.runId) return null;

            clearDraw();

            message.textContent = "Now draw it. Go!";

            // time bar: only while the player draws
            $("lock-bar").classList.remove("is-hidden");

            void bar.offsetWidth;

            bar.style.transition = "width " + LOCK_SECONDS + "s linear";
            bar.style.width = "0%";

            accepting = true;

            startClock();

            const result = await new Promise(function (resolve) {

                finish = resolve;

                barTimer = setTimeout(function () { resolve("timeout"); },
                    LOCK_SECONDS * 1000);
            });

            clearTimeout(barTimer);

            finish = null;

            accepting = false;

            dragging = false;

            pauseClock();

            resetBar();

            if (id !== engine.runId) return null;

            if (result === "ok") {

                dots.forEach(function (dot, i) {
                    if (path.indexOf(i) !== -1) dot.classList.add("good");
                });

                await sleep(600);

                return true;
            }

            // wrong or too slow: show the right pattern
            message.textContent = result === "timeout" ? "TOO SLOW." : "NOT THAT ONE.";

            clearDraw();

            expected.forEach(function (d, k) {
                dots[d].classList.add("bad");
                dots[d].firstElementChild.textContent = String(k + 1);
            });

            drawLine(expected);

            await sleep(1500);

            return false;
        }

        (async function loop() {

            let attemptNo = 0;

            while (id === engine.runId) {

                attemptNo++;

                stat.textContent = "ROUND " + (lockRound + 1) + " / " + LOCK_LENGTHS.length;

                const ok = await attempt();

                if (id !== engine.runId || ok === null) return;

                if (ok) {

                    lockRound++;

                    if (lockRound >= LOCK_LENGTHS.length) {
                        completeLevel(3);
                        return;
                    }

                    message.textContent = "UNLOCKED. IT GETS LONGER.";

                    await nextRound($("lock-screen").querySelector(".challenge-container"));

                    if (id !== engine.runId) return;

                    continue;
                }

                lockRound = 0;

                if (await askRetry("PATTERN FAILED.") === "board") { openLevels(); return; }

                if (id !== engine.runId) return;
            }

        })();
    }

    // =====================================================
    // CHALLENGE 4: REFLEX (a square glows, touch it)
    // The squares glow faster and faster. Missed ones are counted.
    // =====================================================

    const REFLEX_ROUNDS = 40;

    function startReflex() {

        const id = engine.runId;

        const pad = $("grid-pad");
        const stat = $("grid-stat");

        pad.innerHTML = "";

        const tiles = [];

        for (let i = 0; i < 9; i++) {

            const tile = document.createElement("button");

            tile.type = "button";
            tile.className = "tile";
            tile.setAttribute("aria-label", "Square " + (i + 1));

            pad.appendChild(tile);

            tiles.push(tile);
        }

        startLive("grid-time");

        engine.activeCleanup = function () { pad.innerHTML = ""; };

        let missed = 0;
        let glowing = -1;
        let hitResolve = null;

        pad.onclick = function (event) {

            const tile = event.target.closest(".tile");

            if (!tile) return;

            const index = tiles.indexOf(tile);

            if (index === glowing && hitResolve) {
                hitResolve(true);
            } else {
                tile.classList.remove("nope");
                void tile.offsetWidth;
                tile.classList.add("nope");
            }
        };

        function drawStat(round) {
            stat.textContent =
                "ROUND " + round + " / " + REFLEX_ROUNDS + " \u00b7 MISSED " + missed;
        }

        (async function run() {

            drawStat(0);

            await runCountdown(id, pad);

            if (id !== engine.runId) return;

            startClock();

            let last = -1;

            for (let round = 0; round < REFLEX_ROUNDS; round++) {

                if (round > 0 && round % 10 === 0) {

                    await nextRound($("grid-screen").querySelector(".challenge-container"));

                    if (id !== engine.runId) return;

                    startClock();
                }

                const progress = round / (REFLEX_ROUNDS - 1);

                const glowMs = Math.round(1150 - 700 * progress);
                const gapMs = Math.round(420 - 250 * progress);

                let index = randInt(9);

                while (index === last) index = randInt(9);

                last = index;

                drawStat(round + 1);

                const tile = tiles[index];

                tile.classList.add("glow");

                glowing = index;

                const hit = await new Promise(function (resolve) {

                    hitResolve = resolve;

                    setTimeout(function () { resolve(false); }, glowMs);
                });

                hitResolve = null;

                glowing = -1;

                if (id !== engine.runId) return;

                tile.classList.remove("glow");

                if (hit) {
                    tile.classList.add("hit");
                } else {
                    missed++;
                    tile.classList.add("miss");
                }

                drawStat(round + 1);

                setTimeout(function () {
                    tile.classList.remove("hit", "miss");
                }, 260);

                await sleep(gapMs);

                if (id !== engine.runId) return;
            }

            pauseClock();

            completeLevel(4, { missed: missed });

        })();
    }

    // =====================================================
    // CHALLENGE 5: TWO DOORS
    // One door leads out. The question tells you which.
    // =====================================================


    let lastDoorPuzzle = -1;

    function nextDoorPuzzle() {

        let index = randInt(DOOR_PUZZLES.length);

        while (index === lastDoorPuzzle) index = randInt(DOOR_PUZZLES.length);

        lastDoorPuzzle = index;

        return DOOR_PUZZLES[index]();
    }

    function startDoors() {

        const id = engine.runId;

        const doorsBox = $("doors");
        const message = $("doors-message");
        const stat = $("doors-stat");
        const question = $("doors-question");

        startLive("doors-time");

        engine.activeCleanup = function () {
            doorsBox.onclick = null;
            doorsBox.innerHTML = "";
            question.innerHTML = "";
        };

        async function attempt() {

            const puzzle = nextDoorPuzzle();

            question.innerHTML =
                '<span class="q-rule">' + escapeHtml(puzzle.rule) + '</span>' +
                '<span class="q-main">' + escapeHtml(puzzle.question) + '</span>';

            doorsBox.innerHTML = "";

            ["left", "right"].forEach(function (side) {

                const door = document.createElement("button");

                door.type = "button";
                door.className = "door" +
                    (puzzle.colors ? " is-" + puzzle.colors[side] : "");
                door.dataset.side = side;
                door.setAttribute("aria-label", side + " door: " + puzzle.plates[side]);
                door.innerHTML =
                    '<span class="door-plate">' + escapeHtml(puzzle.plates[side]) + '</span>' +
                    '<span class="door-leaf"><i class="door-knob"></i></span>';

                doorsBox.appendChild(door);
            });

            message.textContent = "One door leads out.";

            startClock();

            const side = await new Promise(function (resolve) {

                doorsBox.onclick = function (event) {

                    const door = event.target.closest(".door");

                    if (!door || doorsBox.classList.contains("locked")) return;

                    doorsBox.classList.add("locked");

                    resolve(door.dataset.side);
                };
            });

            if (id !== engine.runId) return null;

            pauseClock();

            const chosen = doorsBox.querySelector('[data-side="' + side + '"]');

            const correct = side === puzzle.answer;

            chosen.classList.add(correct ? "open" : "wrong");

            if (!correct) {
                message.textContent = "WRONG DOOR.";
                doorsBox.querySelector('[data-side="' + puzzle.answer + '"]')
                    .classList.add("reveal");
            } else {
                message.textContent = "The door opens.";
            }

            await sleep(correct ? 1100 : 1600);

            doorsBox.classList.remove("locked");

            return correct;
        }

        (async function loop() {

            let attemptNo = 0;
            let solved = 0;

            while (id === engine.runId) {

                attemptNo++;

                stat.textContent = "DOOR " + (solved + 1) + " / 3";

                const ok = await attempt();

                if (id !== engine.runId || ok === null) return;

                if (ok) {
                    solved++;
                    if (solved >= 3) { completeLevel(5); return; }
                    await nextRound(document.querySelector("#doors-screen .challenge-container"));
                    if (id !== engine.runId) return;
                    continue;
                }

                solved = 0;

                if (await askRetry("WRONG DOOR.") === "board") { openLevels(); return; }

                if (id !== engine.runId) return;
            }

        })();
    }

    // =====================================================
    // CHALLENGES 6-10
    // =====================================================

    function askRetry(text) {

        return new Promise(function (resolve) {

            pauseClock();

            const box = document.createElement("div");

            box.className = "retry-box";
            box.innerHTML =
                '<p>' + escapeHtml(text) + '</p>' +
                '<div><button type="button" data-a="r">RESTART</button>' +
                '<button type="button" data-a="b" class="ghost">BOARD</button></div>';

            box.addEventListener("click", function (event) {

                const b = event.target.closest("button");

                if (!b) return;

                box.remove();

                resolve(b.dataset.a === "b" ? "board" : "restart");
            });

            $("game").appendChild(box);
        });
    }

    function nextRound(host) {

        return new Promise(function (resolve) {

            pauseClock();

            const b = document.createElement("button");

            b.type = "button";
            b.className = "next-btn";
            b.textContent = "START NEXT ROUND";
            b.onclick = function () { b.remove(); resolve(); };

            host.appendChild(b);

            b.focus();
        });
    }

    function resetQuizBar() {

        const bar = $("quiz-bar").firstElementChild;

        bar.style.transition = "none";
        bar.style.width = "100%";

        $("quiz-bar").classList.add("is-hidden");
    }

    function timed(ms, promise) {

        const bar = $("quiz-bar").firstElementChild;

        const holder = $("quiz-bar");

        bar.style.transition = "none";
        bar.style.width = "100%";
        holder.classList.remove("is-hidden");
        void bar.offsetWidth;
        bar.style.transition = "width " + ms + "ms linear";
        bar.style.width = "0%";

        return Promise.race([promise, sleep(ms).then(function () { return null; })])
            .then(function (value) {
                holder.classList.add("is-hidden");
                return value;
            });
    }

    function quizMsg(text) { $("quiz-message").textContent = text; }

    function diffPick(pool, level, used) {

        const fresh = pool.filter(function (q) { return used.indexOf(q) === -1; });
        const same = fresh.filter(function (q) { return q.difficulty === level; });
        const q = pick(same.length ? same : (fresh.length ? fresh : pool));

        used.push(q);

        return q;
    }

    function optionButtons(items, onPick, keepOpen) {

        const row = document.createElement("div");

        row.className = "quiz-opts";

        items.forEach(function (item) {

            const b = document.createElement("button");

            b.type = "button";
            b.className = "quiz-opt";
            b.textContent = item;
            b.onclick = function () {
                if (b.disabled) return;
                if (!keepOpen) b.disabled = true;
                onPick(item, b);
            };

            row.appendChild(b);
        });

        $("quiz-stage").appendChild(row);

        return row;
    }

    // Rounds in a row. A wrong answer (or a timeout) ends the run and
    // the player picks RESTART or BOARD.
    async function runRounds(id, n, title, rounds, play) {

        $("quiz-label").textContent = "CHALLENGE " + pad(n);
        $("quiz-title").textContent = title;

        startLive("quiz-time");

        engine.activeCleanup = function () { $("quiz-stage").innerHTML = ""; };

        let i = 0;

        while (i < rounds) {

            $("quiz-stat").textContent = "ROUND " + (i + 1) + " / " + rounds;
            $("quiz-stage").innerHTML = "";
            resetQuizBar();

            const fail = await play(i);

            pauseClock();

            if (id !== engine.runId) return;

            if (fail === "") {
                i++;
                if (i < rounds) {
                    quizMsg("Round complete.");
                    $("quiz-stage").innerHTML = "";
                    await nextRound($("quiz-stage"));
                    if (id !== engine.runId) return;
                }
                continue;
            }

            quizMsg(fail);

            await sleep(900);

            if (id !== engine.runId) return;

            if (await askRetry(fail) === "board") { openLevels(); return; }

            if (id !== engine.runId) return;

            i = 0;
        }

        completeLevel(n);
    }

    // Memorise a row of symbols, then rebuild it in order
    async function rebuild(id, seq, pool, secs) {

        const show = document.createElement("div");

        show.className = "quiz-big";
        show.textContent = seq.join(" ");

        $("quiz-stage").appendChild(show);

        for (let t = secs; t > 0; t--) {
            quizMsg("Memorise it. " + t);
            await sleep(1000);
            if (id !== engine.runId) return "";
        }

        show.textContent = seq.map(function () { return "?"; }).join(" ");

        quizMsg("Rebuild it in order.");

        const got = [];

        startClock();

        await timed(seq.length * 4000, new Promise(function (resolve) {

            optionButtons(pool, function (item) {
                got.push(item);
                show.textContent = got.join(" ");
                if (got.length === seq.length) resolve(true);
            }, true);
        }));

        if (id !== engine.runId) return "";

        if (got.length < seq.length) return "TOO SLOW.";

        return got.join() === seq.join() ? "" : "WRONG ORDER.";
    }

    function startMemory() {

        const id = engine.runId;

        const all = Array.from(new Set([].concat.apply([], memoryQuestions)));

        runRounds(id, 6, "MEMORY TEST", 4, function (i) {
            return rebuild(id, pick(memoryQuestions), shuffled(all), 8 - i);
        });
    }

    function startRecall() {

        const id = engine.runId;

        runRounds(id, 10, "PATTERN RECALL", 4, function (i) {

            const q = pick(patternQuestions);

            return rebuild(id, q.pattern, shuffled(q.options), 8 - i);
        });
    }

    function startWord() {

        const id = engine.runId;
        const used = [];

        runRounds(id, 7, "RIDDLES", 6, async function (i) {

            const q = diffPick(wordQuestions, i < 2 ? "easy" : i < 4 ? "medium" : "hard", used);

            quizMsg("Answer the riddle. 30 seconds.");

            const clue = document.createElement("div");

            clue.className = "quiz-big small";
            clue.textContent = q.clue;

            const input = document.createElement("input");

            input.type = "text";
            input.className = "quiz-input";
            input.placeholder = "Your answer";
            input.autocomplete = "off";

            const go = document.createElement("button");

            go.type = "button";
            go.textContent = "ANSWER";

            $("quiz-stage").appendChild(clue);
            $("quiz-stage").appendChild(input);
            $("quiz-stage").appendChild(go);

            input.focus();

            startClock();

            const answer = await timed(30000, new Promise(function (resolve) {
                go.onclick = function () { resolve(input.value); };
                input.onkeydown = function (e) { if (e.key === "Enter") resolve(input.value); };
            }));

            if (id !== engine.runId) return "";

            if (answer === null) return "TIME'S UP.";

            const ok = [q.word].concat(q.accept || []).some(function (w) {
                return w.toUpperCase() === answer.trim().toUpperCase();
            });

            return ok ? "" : "WRONG. IT WAS " + q.word + ".";
        });
    }

    async function choice(id, q, secs) {

        quizMsg(q.question);

        startClock();

        const picked = await timed(secs * 1000, new Promise(function (resolve) {
            optionButtons(shuffled(q.options), function (item) { resolve(item); });
        }));

        if (id !== engine.runId) return "";

        if (picked === null) return "TIME'S UP.";

        return picked === q.answer ? "" : "WRONG ANSWER.";
    }

    function startObserve() {

        const id = engine.runId;
        const used = [];

        runRounds(id, 8, "OBSERVATION", 5, async function (i) {

            const q = diffPick(observationQuestions, i < 2 ? "easy" : i < 4 ? "medium" : "hard", used);

            const scene = document.createElement("div");

            scene.className = "quiz-big";
            scene.textContent = q.scene;

            $("quiz-stage").appendChild(scene);

            for (let t = 8 - i; t > 0; t--) {
                quizMsg("Study the scene. " + t);
                await sleep(1000);
                if (id !== engine.runId) return "";
            }

            scene.textContent = "\u2753";

            return choice(id, q, 12);
        });
    }

    function startLogic() {

        const id = engine.runId;
        const used = [];

        runRounds(id, 9, "LOGIC", 6, async function (i) {

            const q = diffPick(logicQuestions, i < 2 ? "easy" : i < 4 ? "medium" : "hard", used);

            const box = document.createElement("div");

            box.className = "quiz-big";
            box.textContent = q.question;

            $("quiz-stage").appendChild(box);

            return choice(id, q, 20 - i * 2);
        });
    }


    return { startRobots, startCards, startLock, startReflex, startDoors, startMemory, startRecall, startWord, startObserve, startLogic };
}

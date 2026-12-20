import { sleep, pad, randInt, pick, shuffled, escapeHtml } from "./src/game-utils.mjs";
import * as Progress from "./src/progress.mjs";
import { TOTAL, FINAL, emptySave } from "./src/progress.mjs";
import { LEVELS, TILTS, RESULT_MESSAGES } from "./src/game-data.mjs";
import { createChallenges } from "./src/challenges.mjs";
import { createLeaderboardService } from "./src/leaderboard.mjs";


// =====================================================
// THE LAST SECOND — script.js
//
// Story:   title -> character -> name -> school -> hallway
//          -> (Psycho intro, first time only) -> THE BOARD
// Board:   five challenges, each unlocked by the one before,
//          then the final test. Progress is saved on this device.
// =====================================================

const SUPABASE_URL = "https://ovrqybbmrhzfsglwchoc.supabase.co";
const SUPABASE_PUBLISHABLE_KEY = "sb_publishable_COGRe74WATPeKdJ72_NrUw_fK6AlowZ";

const supabaseClient = window.supabase.createClient(
    SUPABASE_URL,
    SUPABASE_PUBLISHABLE_KEY
);

// ---------- SMALL HELPERS ----------

const $ = function (id) { return document.getElementById(id); };

// ---------- ELEMENTS ----------

const screens = Array.from(document.querySelectorAll("#game > section"));

const restartGameBtn = $("restart-game-btn");
const restartConfirm = $("restart-confirm");

const psychoScreen = $("psycho-screen");
const psychoText = $("psycho-text");
const psychoName = $("psycho-name");
const psychoNext = $("psycho-next");
const psychoSkip = $("psycho-skip");
const psychoActions = $("psycho-actions");

const finalMessage = $("final-message");
const finalTarget = $("final-target");
const finalTimer = $("final-timer");
const finalStart = $("final-start");
const finalStop = $("final-stop");

// ---------- SCREENS ----------

let topMode = null;   // "levels" | "menu" | null

function setTopButton(mode) {

    topMode = mode;

    if (mode === null) {
        restartGameBtn.style.display = "none";
        return;
    }

    restartGameBtn.textContent = mode === "levels" ? "LEVELS" : "MENU";
    restartGameBtn.style.display = "block";
}

function showScreen(id) {

    screens.forEach(function (screen) {
        screen.style.display = screen.id === id ? "block" : "none";
    });

    window.scrollTo(0, 0);
}

// =====================================================
// SAVED PROGRESS (this device)
// =====================================================

let save = Progress.loadSave();
function persist() { Progress.writeSave(save); }
function forgetPlayer() { save = null; Progress.clearSave(); }
function isCleared(n) { return Progress.isCleared(save, n); }
function isUnlocked(n) { return Progress.isUnlocked(save, n); }
function clearedCount() { return Progress.clearedCount(save); }
function allChallengesCleared() { return Progress.allChallengesCleared(save); }
function totalTime() { return Progress.totalTime(save); }
function totalMissed() { return Progress.totalMissed(save); }
function nextTarget() { return Progress.nextTarget(save); }

// =====================================================
// CONFIRM BOX (reset progress, new player)
// =====================================================

let confirmAction = null;

function askConfirm(title, text, yesLabel, onYes) {

    $("confirm-title").textContent = title;
    $("confirm-text").textContent = text;
    $("restart-confirm-btn").textContent = yesLabel;

    confirmAction = onYes;

    restartConfirm.style.display = "flex";

    // The safe choice has the focus
    $("restart-cancel-btn").focus();
}

$("restart-confirm-btn").addEventListener("click", function () {

    const action = confirmAction;

    confirmAction = null;

    restartConfirm.style.display = "none";

    if (action) action();
});

$("restart-cancel-btn").addEventListener("click", function () {

    confirmAction = null;

    restartConfirm.style.display = "none";
});

// =====================================================
// TITLE, CHARACTER, NAME, SCHOOL, HALLWAY
// =====================================================

const DEFAULT_BRIEFING =
    "Someone called you intelligent. Ten challenges, each with " +
    "its own clock. Your time is being recorded.";

let pendingGender = "";

function refreshStartScreen() {

    if (save) {

        $("start-btn-label").textContent = "CONTINUE";

        $("new-player-btn").hidden = false;

        $("briefing-text").textContent =
            "Welcome back, " + save.name + ". " +
            clearedCount() + " of 10 challenges cleared.";

    } else {

        $("start-btn-label").textContent = "START GAME";

        $("new-player-btn").hidden = true;

        $("briefing-text").textContent = DEFAULT_BRIEFING;
    }
}

function goTitle() {

    stopLevel();

    clearInterval(finalTimerInterval);

    showScreen("start-screen");

    setTopButton(null);

    refreshStartScreen();
}

$("start-btn").addEventListener("click", function () {

    if (save) {
        openLevels();
        return;
    }

    showScreen("character-screen");
});

$("new-player-btn").addEventListener("click", function () {

    askConfirm(
        "NEW PLAYER?",
        "This removes " + save.name + "'s saved progress from this device.",
        "YES, START OVER",
        function () {
            forgetPlayer();
            refreshStartScreen();
            showScreen("character-screen");
        }
    );
});

$("boy-btn").addEventListener("click", function () {
    pendingGender = "boy";
    showScreen("name-screen");
    $("player-name").focus();
});

$("girl-btn").addEventListener("click", function () {
    pendingGender = "girl";
    showScreen("name-screen");
    $("player-name").focus();
});

$("continue-btn").addEventListener("click", function () {

    const name = $("player-name").value.trim();

    if (name === "") {
        $("name-error").textContent = "Please enter your name.";
        return;
    }

    $("name-error").textContent = "";

    save = emptySave();
    save.name = name;
    save.gender = pendingGender || "boy";
    persist();

    showScreen("school-screen");
});

$("enter-school-btn").addEventListener("click", function () {
    showScreen("hallway-screen");
});

$("hallway-continue").addEventListener("click", function () {

    if (save && !save.introSeen) {

        showScreen("psycho-screen");

        startPsychoDialogue();

    } else {

        openLevels();
    }
});

// =====================================================
// PSYCHO DIALOGUE
// =====================================================

let dialogues = [];
let dialogueIndex = 0;
let dialogueTyping = null;
let psychoMode = "intro";   // "intro" | "twist" | "ending"

function startPsychoDialogue() {

    psychoMode = "intro";

    setTopButton(null);

    psychoName.textContent = "PSYCHO";

    dialogues = [
        "Good evening, " + (save ? save.name : "Stranger") + ".",
        "Do you know why you're here?",
        "You were chosen because someone called you intelligent.",
        "But intelligence is easy to measure.",
        "Let's see how useful it really is.",
        "There will be ten challenges.",
        "Every challenge will have its own clock.",
        "Your time will be recorded.",
        "Finish all ten challenges...",
        "and you will be free."
    ];

    dialogueIndex = 0;

    showDialogue(dialogues[dialogueIndex]);
}

function startTwistDialogue() {

    psychoMode = "twist";

    showScreen("psycho-screen");

    setTopButton(null);

    psychoName.textContent = "PSYCHO";

    dialogues = [
        "You made it.",
        "All ten challenges.",
        "You probably thought this was the end.",
        "I told you the first person to finish would be released.",
        "That was the first lie.",
        "There was never a first place.",
        "There was never a second place.",
        "There was only one final test.",
        "And this one isn't about intelligence.",
        "It's about time.",
        "Let's see how well you can control it."
    ];

    dialogueIndex = 0;

    showDialogue(dialogues[dialogueIndex]);
}

function startLoseEnding() {

    psychoMode = "ending";

    showScreen("psycho-screen");

    setTopButton(null);

    psychoName.textContent = "PSYCHO";

    dialogues = [
        "You missed.",
        "But... I understand.",
        "You know what that feels like, don't you?",
        "Being almost good enough.",
        "Being a little too slow.",
        "They used to laugh at me for the same thing.",
        "They called me useless.",
        "Maybe that's why I chose you.",
        "Because you're like me.",
        "Maybe you were never supposed to win."
    ];

    dialogueIndex = 0;

    showDialogue(dialogues[dialogueIndex]);
}

function startWinEnding() {

    psychoMode = "ending";

    showScreen("psycho-screen");

    setTopButton(null);

    psychoName.textContent = "PSYCHO";

    dialogues = [
        "You did it.",
        "You actually hit the target.",
        "Perfect.",
        "Do you know what I hate about people like you?",
        "You make it look easy.",
        "You succeed where I failed.",
        "You remind me of everything I could never become.",
        "I don't want to watch you walk away.",
        "So congratulations.",
        "You won the game.",
        "But you don't get to leave."
    ];

    dialogueIndex = 0;

    showDialogue(dialogues[dialogueIndex]);
}

// The last line of the opening scene opens the board
function updatePsychoButton() {

    const isIntro = psychoMode === "intro";

    const isLastLine = dialogueIndex === dialogues.length - 1;

    psychoNext.textContent =
        isIntro && isLastLine ? "OPEN THE BOARD" : "CONTINUE";

    psychoActions.classList.toggle("centered", isIntro && isLastLine);

    // Nothing left to skip on the last line
    psychoSkip.style.display = isLastLine ? "none" : "";
}

function showDialogue(dialogue) {

    if (dialogueTyping !== null) {
        clearInterval(dialogueTyping);
        dialogueTyping = null;
    }

    psychoText.textContent = "";

    psychoNext.classList.remove("visible");

    updatePsychoButton();

    let index = 0;

    dialogueTyping = setInterval(function () {

        psychoText.textContent += dialogue[index];

        index++;

        if (index >= dialogue.length) {

            clearInterval(dialogueTyping);

            dialogueTyping = null;

            psychoNext.classList.add("visible");
        }

    }, 45);
}

// Show the whole current line at once
function finishDialogueTyping() {

    if (dialogueTyping === null) return false;

    clearInterval(dialogueTyping);

    dialogueTyping = null;

    psychoText.textContent = dialogues[dialogueIndex];

    psychoNext.classList.add("visible");

    return true;
}

// Jump straight to the last line of the scene
function skipDialogueScene() {

    if (dialogues.length === 0) return;

    if (dialogueTyping !== null) {
        clearInterval(dialogueTyping);
        dialogueTyping = null;
    }

    dialogueIndex = dialogues.length - 1;

    psychoText.textContent = dialogues[dialogueIndex];

    updatePsychoButton();

    psychoNext.classList.add("visible");
}

psychoSkip.addEventListener("click", skipDialogueScene);

// Tap / click the box while a line is typing to show it instantly
document.querySelector(".psycho-dialogue").addEventListener(
    "click",
    function (event) {

        if (event.target.closest("button")) return;

        finishDialogueTyping();
    }
);

psychoNext.addEventListener("click", function () {

    dialogueIndex++;

    if (dialogueIndex < dialogues.length) {

        showDialogue(dialogues[dialogueIndex]);

        return;
    }

    if (psychoMode === "ending") {

        openLeaderboard();

    } else if (psychoMode === "twist") {

        save.twistSeen = true;
        persist();

        startFinalChallenge();

    } else {

        save.introSeen = true;
        persist();

        openLevels();
    }
});

// =====================================================
// THE BOARD (level select)
// =====================================================

function levelNote(text) {
    $("levels-note").textContent = text;
}

function cardHtml(label, name, state, meta) {

    const stateText =
        state === "locked" ? "LOCKED" :
        state === "cleared" ? "CLEARED" : "READY";

    return (
        '<i class="pin"></i>' +
        '<span class="level-no">' + label + '</span>' +
        '<span class="level-name">' + name + '</span>' +
        '<span class="level-state">' + stateText + '</span>' +
        '<span class="level-meta">' + meta + '</span>'
    );
}

function renderLevels() {

    const board = $("levels-board");

    board.innerHTML = "";

    LEVELS.forEach(function (level, index) {

        const state = isCleared(level.n) ? "cleared" :
            isUnlocked(level.n) ? "open" : "locked";

        let meta = "&nbsp;";

        if (state === "cleared") {

            const record = save.levels[level.n];

            meta = record.time.toFixed(2) + "s";

            if (level.n === 4) meta += " &middot; " + (record.missed || 0) + " missed";

        } else if (state === "open" && save.spent[level.n]) {

            meta = save.spent[level.n].toFixed(1) + "s so far";
        }

        const card = document.createElement("button");

        card.type = "button";
        card.className = "level-card is-" + state;
        card.dataset.level = String(level.n);
        card.style.setProperty("--tilt", TILTS[index % TILTS.length] + "deg");
        card.setAttribute("aria-disabled", state === "locked" ? "true" : "false");
        card.setAttribute("aria-label",
            "Challenge " + pad(level.n) + ", " + level.name + ", " + state);
        card.innerHTML = cardHtml(pad(level.n), level.name, state, meta);

        board.appendChild(card);
    });

    // The final test
    const finalState = save.finalDone ? "cleared" :
        allChallengesCleared() ? "open" : "locked";

    const finalCard = document.createElement("button");

    finalCard.type = "button";
    finalCard.className = "level-card is-final is-" + finalState;
    finalCard.dataset.level = String(FINAL);
    finalCard.style.setProperty("--tilt", "-0.6deg");
    finalCard.setAttribute("aria-disabled", finalState === "locked" ? "true" : "false");
    finalCard.setAttribute("aria-label", "Final test, " + finalState);
    finalCard.innerHTML = cardHtml(
        "FINAL",
        "THE LAST SECOND",
        finalState,
        finalState === "cleared" && save.finalAccuracy !== null
            ? "ACCURACY " + Number(save.finalAccuracy).toFixed(2) + "s"
            : "&nbsp;"
    );

    board.appendChild(finalCard);

    // Left column
    $("levels-case").textContent = "CASE FILE \u00b7 " + save.name.toUpperCase();

    let summary =
        clearedCount() + " of 10 challenges cleared. Time so far: " +
        totalTime().toFixed(2) + "s.";

    if (isCleared(4)) summary += " Missed: " + totalMissed() + ".";

    $("levels-summary").textContent = summary;

    const target = nextTarget();

    $("levels-continue-label").textContent =
        target === 0 ? "LEADERBOARD" :
        target === FINAL ? "THE FINAL TEST" :
        "CONTINUE \u00b7 CHALLENGE " + pad(target);

    levelNote("");
}

function openLevels() {

    stopLevel();

    clearInterval(finalTimerInterval);

    showScreen("levels-screen");

    setTopButton("menu");

    renderLevels();
}

function openLevelCard(n) {

    if (n === FINAL) {

        if (!allChallengesCleared()) {
            levelNote("Locked. Clear all ten challenges first.");
        } else if (save.finalDone) {
            levelNote("The final test is done. Reset progress to play again.");
        } else {
            startFinalFlow();
        }

        return;
    }

    if (isCleared(n)) {
        levelNote("Challenge " + pad(n) + " is already cleared.");
        return;
    }

    if (!isUnlocked(n)) {
        levelNote("Locked. Clear challenge " + pad(n - 1) + " first.");
        return;
    }

    enterLevel(n);
}

$("levels-board").addEventListener("click", function (event) {

    const card = event.target.closest(".level-card");

    if (!card) return;

    openLevelCard(Number(card.dataset.level));
});

$("levels-continue").addEventListener("click", function () {

    const target = nextTarget();

    if (target === 0) {
        openLeaderboard();
    } else {
        openLevelCard(target);
    }
});

$("levels-reset").addEventListener("click", function () {

    askConfirm(
        "RESET PROGRESS?",
        "All cleared challenges and times will be erased. Your name is kept.",
        "YES, RESET",
        function () {

            save.levels = {};
            save.spent = {};
            save.finalDone = false;
            save.finalAccuracy = null;
            save.scoreSaved = false;
            save.submissionId = null;
            save.twistSeen = false;
            persist();

            renderLevels();

            levelNote("Progress reset.");
        }
    );
});

$("levels-menu").addEventListener("click", goTitle);

restartGameBtn.addEventListener("click", function () {

    if (topMode === "levels") {
        openLevels();
    } else if (topMode === "menu") {
        goTitle();
    }
});

// =====================================================
// LEVEL ENGINE: clock, cleanup, completion
// =====================================================

let currentLevel = 0;
let runId = 0;                 // changes whenever a level is left
let activeCleanup = null;
let clockStart = null;
let liveTimer = null;

function startClock() {
    if (clockStart === null) clockStart = performance.now();
}

// Add the time of the running attempt to this level's total
function pauseClock() {

    if (clockStart === null || !save || !currentLevel) {
        clockStart = null;
        return;
    }

    const elapsed = (performance.now() - clockStart) / 1000;

    clockStart = null;

    if (currentLevel <= TOTAL) {
        save.spent[currentLevel] =
            Number(((save.spent[currentLevel] || 0) + elapsed).toFixed(3));
        persist();
    }
}

function levelSeconds() {

    const base = save && currentLevel ? (save.spent[currentLevel] || 0) : 0;

    return base +
        (clockStart === null ? 0 : (performance.now() - clockStart) / 1000);
}

function startLive(elementId) {

    clearInterval(liveTimer);

    const element = $(elementId);

    function draw() {
        element.textContent = "TIME " + levelSeconds().toFixed(1);
    }

    draw();

    liveTimer = setInterval(draw, 100);
}

function stopLevel() {

    runId++;

    if (activeCleanup) {

        try { activeCleanup(); } catch (error) { /* ignore */ }

        activeCleanup = null;
    }

    document.querySelectorAll(".retry-box, .next-btn").forEach(function (b) { b.remove(); });

    pauseClock();

    clearInterval(liveTimer);

    currentLevel = 0;
}

function enterLevel(n) {

    stopLevel();

    currentLevel = n;

    showScreen(LEVELS[n - 1].screen);

    setTopButton("levels");

    const starters = [startRobots, startCards, startLock, startReflex, startDoors,
        startMemory, startWord, startObserve, startLogic, startRecall];

    starters[n - 1]();
}

function completeLevel(n, extra) {

    pauseClock();

    clearInterval(liveTimer);

    const time = Number((save.spent[n] || 0).toFixed(2));

    save.levels[n] = Object.assign({ time: time }, extra || {});

    delete save.spent[n];

    persist();

    showLevelResult(n);
}

let resultLevel = 0;

function showLevelResult(n) {

    resultLevel = n;

    // The clock is stopped, so leave the level but keep its results
    runId++;
    activeCleanup = null;
    currentLevel = 0;

    showScreen("level-result-screen");

    setTopButton("menu");

    const record = save.levels[n];

    $("level-result-label").textContent = "CHALLENGE " + pad(n);
    $("level-result-message").textContent = RESULT_MESSAGES[n];
    $("level-result-time").textContent =
        "TIME: " + record.time.toFixed(2) + " SECONDS";
    $("level-result-extra").textContent =
        n === 4 ? "MISSED: " + (record.missed || 0) : "";

    $("level-result-next").textContent =
        n < TOTAL ? "START CHALLENGE " + pad(n + 1) : "THE FINAL TEST";
}

$("level-result-next").addEventListener("click", function () {

    if (resultLevel < TOTAL) {
        enterLevel(resultLevel + 1);
    } else {
        startFinalFlow();
    }
});

$("level-result-levels").addEventListener("click", openLevels);

// 3, 2, 1 inside a container
async function runCountdown(id, container) {

    const overlay = document.createElement("div");

    overlay.className = "countdown";

    container.appendChild(overlay);

    const steps = ["3", "2", "1", "GO"];

    for (let i = 0; i < steps.length; i++) {

        overlay.textContent = steps[i];

        await sleep(i === steps.length - 1 ? 350 : 650);

        if (id !== runId) break;
    }

    overlay.remove();
}

// =====================================================
// Challenge controller: shared clock and cancellation state stay here.
const { startRobots, startCards, startLock, startReflex, startDoors, startMemory, startRecall, startWord, startObserve, startLogic } = createChallenges({
    $, openLevels, startClock, pauseClock, startLive, completeLevel, runCountdown,
    get runId() { return runId; },
    set activeCleanup(cleanup) { activeCleanup = cleanup; }
});

// =====================================================
// FINAL CHALLENGE: stop the clock at 10.00
// =====================================================

let finalTargetTime = 10;
let finalStartTime = 0;
let finalTimerInterval = null;
let finalAccuracy = 0;

function startFinalFlow() {

    if (save.twistSeen) {
        startFinalChallenge();
    } else {
        startTwistDialogue();
    }
}

function startFinalChallenge() {

    stopLevel();

    showScreen("final-screen");

    setTopButton("levels");

    finalTargetTime = 10;

    finalTarget.textContent =
        "TARGET: " + finalTargetTime.toFixed(2) + " SECONDS";

    finalTimer.textContent = "0.00";

    finalMessage.textContent = "Stop the clock as close to the target as possible.";

    finalStart.style.display = "block";
    finalStop.style.display = "none";

    clearInterval(finalTimerInterval);
}

finalStart.addEventListener("click", function () {

    finalStart.style.display = "none";
    finalStop.style.display = "block";

    finalMessage.textContent = "STOP THE CLOCK AT THE TARGET.";

    finalStartTime = performance.now();

    finalTimerInterval = setInterval(function () {

        const elapsed = (performance.now() - finalStartTime) / 1000;

        finalTimer.textContent = elapsed.toFixed(2);

    }, 10);
});

finalStop.addEventListener("click", function () {

    clearInterval(finalTimerInterval);

    const finalTime = (performance.now() - finalStartTime) / 1000;

    finalTimer.textContent = finalTime.toFixed(2);

    finalStart.style.display = "none";
    finalStop.style.display = "none";

    setTopButton(null);

    const difference = Math.abs(finalTime - finalTargetTime);

    finalAccuracy = parseFloat(difference.toFixed(2));

    finalMessage.textContent =
        "STOPPED: " + finalTime.toFixed(2) +
        " SECONDS | ACCURACY: " + finalAccuracy.toFixed(2) + " SECONDS";

    if (difference <= 0.05) {

        save.finalDone = true;
        save.finalAccuracy = finalAccuracy;
        persist();

        saveLeaderboardScore();

        setTimeout(startWinEnding, 2500);

    } else {

        setTimeout(startLoseEnding, 2500);
    }
});

// =====================================================
// LEADERBOARD
// =====================================================

const leaderboard = createLeaderboardService({
    client: supabaseClient, getSave: () => save, allCleared: allChallengesCleared,
    getTotalTime: totalTime, persist
});
function saveLeaderboardScore() { return leaderboard.submit(); }

async function displayLeaderboard() {

    const entries = $("leaderboard-entries");

    entries.innerHTML =
        "<p style='text-align:center; padding:30px;'>LOADING...</p>";

    const result = await leaderboard.listScores();

    if (result.error) {

        console.error("LEADERBOARD LOAD ERROR:", result.error);

        entries.innerHTML =
            "<p style='text-align:center; padding:30px;'>FAILED TO LOAD LEADERBOARD</p>";

        return;
    }

    entries.innerHTML = "";

    result.data.forEach(function (player, index) {

        const entry = document.createElement("div");

        entry.classList.add("leaderboard-entry");

        const missed = player.missed === undefined || player.missed === null ?
            "-" : String(player.missed);

        entry.innerHTML =
            '<span class="leaderboard-rank">' + (index + 1) + '</span>' +
            '<span>' + escapeHtml(player.name) + '</span>' +
            '<span>' + escapeHtml(player.gender) + '</span>' +
            '<span class="leaderboard-time">' +
                Number(player.total_time).toFixed(2) + 's</span>' +
            '<span class="leaderboard-missed">' + escapeHtml(missed) + '</span>' +
            '<span class="leaderboard-accuracy">' +
                Number(player.accuracy).toFixed(2) + 's</span>';

        entries.appendChild(entry);
    });
}

function openLeaderboard() {

    stopLevel();

    clearInterval(finalTimerInterval);

    showScreen("leaderboard-screen");

    setTopButton(null);

    // Retry a previously completed but unsaved run without creating duplicate rows.
    Promise.resolve(saveLeaderboardScore()).then(displayLeaderboard);
}

$("leaderboard-back").addEventListener("click", goTitle);

$("start-leaderboard-btn").addEventListener("click", openLeaderboard);

// Save the running attempt's time if the page is closed mid-level
window.addEventListener("pagehide", pauseClock);

// ---------- START ----------

refreshStartScreen();

// =====================================================
// KEYBOARD: ENTER / SPACE press the main button,
// UP / DOWN move through the menus
// =====================================================

(function () {

    // The main button on each screen
    const MAIN_BUTTON = {
        "start-screen": "start-btn",
        "name-screen": "continue-btn",
        "school-screen": "enter-school-btn",
        "hallway-screen": "hallway-continue",
        "levels-screen": "levels-continue",
        "level-result-screen": "level-result-next"
    };

    // Buttons this handler controls. If one of these still has
    // focus from a mouse click, it is released first so the key
    // press is not counted twice.
    const MANAGED = [
        "psycho-next", "psycho-skip", "final-start", "final-stop"
    ].concat(Object.keys(MAIN_BUTTON).map(function (key) {
        return MAIN_BUTTON[key];
    }));

    function isShown(element) {
        return element !== null &&
            getComputedStyle(element).display !== "none";
    }

    function currentScreenElement() {

        for (let i = 0; i < screens.length; i++) {
            if (isShown(screens[i])) return screens[i];
        }

        return null;
    }

    document.addEventListener("keydown", function (event) {

        // ESC closes the confirm box
        if (event.key === "Escape" && isShown(restartConfirm)) {
            $("restart-cancel-btn").click();
            return;
        }

        if (event.ctrlKey || event.altKey || event.metaKey) return;

        // UP / DOWN: move between the menu rows
        if (event.key === "ArrowDown" || event.key === "ArrowUp") {

            if (isShown(restartConfirm)) return;

            const screen = currentScreenElement();

            if (screen === null ||
                (screen.id !== "start-screen" && screen.id !== "levels-screen")) {
                return;
            }

            const items = Array.from(screen.querySelectorAll(".menu-item"))
                .filter(function (item) { return isShown(item) && !item.hidden; });

            if (items.length === 0) return;

            event.preventDefault();

            let index = items.indexOf(document.activeElement);

            // Nothing focused yet: the first row already looks selected
            if (index === -1) index = 0;

            index += event.key === "ArrowDown" ? 1 : -1;

            index = (index + items.length) % items.length;

            items[index].focus();

            return;
        }

        const isEnter = event.key === "Enter";
        const isSpace = event.key === " ";

        if (!isEnter && !isSpace) return;

        // Holding the key down must not press twice
        if (event.repeat) {
            if (isShown(finalStop)) event.preventDefault();
            return;
        }

        // The confirm box has its own buttons
        if (isShown(restartConfirm)) return;

        const active = document.activeElement;
        const tag = active ? active.tagName : "";

        // Typing: only ENTER in the name box continues
        if (tag === "INPUT" || tag === "TEXTAREA") {
            if (!(isEnter && active.id === "player-name")) return;
        }

        // Any other focused button (cards, doors, SOUND...) keeps
        // its normal keyboard behaviour
        if (tag === "BUTTON" && MANAGED.indexOf(active.id) === -1) return;

        const screen = currentScreenElement();

        if (screen === null) return;

        let target = null;

        if (screen.id === "psycho-screen") {

            event.preventDefault();

            if (tag === "BUTTON") active.blur();

            // First press finishes the typing, the next one continues
            if (finishDialogueTyping()) return;

            if (psychoNext.classList.contains("visible")) {
                psychoNext.click();
            }

            return;
        }

        if (screen.id === "final-screen") {

            if (isShown(finalStart)) {
                target = finalStart;
            } else if (isShown(finalStop)) {
                target = finalStop;
            }

        } else if (MAIN_BUTTON[screen.id]) {

            target = $(MAIN_BUTTON[screen.id]);
        }

        if (target === null || !isShown(target) || target.disabled) return;

        event.preventDefault();

        if (tag === "BUTTON") active.blur();

        target.click();
    });

})();

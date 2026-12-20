import { pick, randInt } from "./game-utils.mjs";

function otherSide(side) { return side === "left" ? "right" : "left"; }

export const LEVELS = [
    { n: 1, name: "ROBOTS", screen: "robots-screen" },
    { n: 2, name: "CARDS", screen: "cards-screen" },
    { n: 3, name: "PATTERN LOCK", screen: "lock-screen" },
    { n: 4, name: "REFLEX", screen: "grid-screen" },
    { n: 5, name: "TWO DOORS", screen: "doors-screen" },
    { n: 6, name: "MEMORY TEST", screen: "quiz-screen" },
    { n: 7, name: "RIDDLES", screen: "quiz-screen" },
    { n: 8, name: "OBSERVATION", screen: "quiz-screen" },
    { n: 9, name: "LOGIC", screen: "quiz-screen" },
    { n: 10, name: "PATTERN RECALL", screen: "quiz-screen" }
];

export const TILTS = [-2.2, 1.6, -1.2, 2, -1.8, 1];

export const RESULT_MESSAGES = {
    1: "Every robot, down.",
    2: "You kept your eyes on it.",
    3: "Your hand remembered.",
    4: "Fast hands.",
    5: "You chose well.",
    6: "Your memory held.",
    7: "Sharp mind.",
    8: "Nothing escaped you.",
    9: "The logic was clear.",
    10: "Every shape in place."
};

export const DOOR_PUZZLES = [

    // both signs lie
    function () {
        const exit = pick(["left", "right"]);
        const other = otherSide(exit);
        const plates = {};
        plates[exit] = "\u201CThe exit is behind the " + other + " door.\u201D";
        plates[other] = "\u201CThe exit is behind this door.\u201D";
        return { rule: "Both signs are lying.", question: "Which door leads out?",
            plates: plates, colors: null, answer: exit };
    },

    // one sign always lies, the other always tells the truth
    function () {
        const liar = pick(["left", "right"]);
        const truth = otherSide(liar);
        const plates = {};
        plates[liar] = "\u201CThe exit is behind this door.\u201D";
        plates[truth] = "\u201CThe " + liar + " sign is lying.\u201D";
        return { rule: "The " + liar + " sign always lies. The " + truth +
            " sign always tells the truth.", question: "Which door leads out?",
            plates: plates, colors: null, answer: truth };
    },

    // both signs tell the truth
    function () {
        const a = pick(["left", "right"]);
        const b = otherSide(a);
        const plates = {};
        plates[a] = "\u201CThe exit is not behind this door.\u201D";
        plates[b] = "\u201CThe exit is not behind the " + a + " door.\u201D";
        return { rule: "Both signs are telling the truth.", question: "Which door leads out?",
            plates: plates, colors: null, answer: b };
    },

    // truthful sign points at the liar's door
    function () {
        const truth = pick(["left", "right"]);
        const liar = otherSide(truth);
        const plates = {};
        plates[truth] = "\u201CThe exit is behind the " + liar + " door.\u201D";
        plates[liar] = "\u201CThe exit is behind the " + truth + " door.\u201D";
        return { rule: "The " + truth + " sign tells the truth. The " + liar + " sign lies.",
            question: "Which door leads out?", plates: plates, colors: null, answer: liar };
    },

    // multiple of 7
    function () {
        const good = 7 * (6 + randInt(8));
        const bad = good + pick([-3, -2, -1, 1, 2, 3]);
        const side = pick(["left", "right"]);
        const plates = {};
        plates[side] = String(good);
        plates[otherSide(side)] = String(bad);
        return { rule: "The doors are numbered.",
            question: "The exit door is marked with a multiple of 7.",
            plates: plates, colors: null, answer: side };
    },

    // next number in a sequence
    function () {
        const sequences = [
            { shown: "2, 6, 12, 20, ?", answer: 30 },
            { shown: "3, 6, 12, 24, ?", answer: 48 },
            { shown: "1, 4, 9, 16, ?", answer: 25 },
            { shown: "1, 1, 2, 3, 5, 8, ?", answer: 13 },
            { shown: "5, 10, 20, 40, ?", answer: 80 }
        ];
        const s = pick(sequences);
        const side = pick(["left", "right"]);
        const plates = {};
        plates[side] = String(s.answer);
        plates[otherSide(side)] = String(s.answer + pick([-4, -2, 2, 4]));
        return { rule: "The exit door carries the next number.",
            question: s.shown, plates: plates, colors: null, answer: side };
    },

    // arithmetic
    function () {
        const a = pick([13, 14, 15, 16, 17, 18, 19]);
        const b = pick([3, 4, 6, 7]);
        const side = pick(["left", "right"]);
        const plates = {};
        plates[side] = String(a * b);
        plates[otherSide(side)] = String(a * b + pick([-6, -3, 3, 6, 10]));
        return { rule: "The doors are numbered.",
            question: "The exit door is marked with " + a + " \u00d7 " + b + ".",
            plates: plates, colors: null, answer: side };
    },

    // the hallway clock
    function () {
        const side = pick(["left", "right"]);
        const plates = {};
        plates[side] = "11:48";
        plates[otherSide(side)] = pick(["11:47", "11:49", "11:38", "12:48"]);
        return { rule: "Each door has a clock.",
            question: "You stepped inside at 11:48 PM. The exit door shows that time.",
            plates: plates, colors: null, answer: side };
    },

    // colours
    function () {
        const redSide = pick(["left", "right"]);
        const plates = {};
        plates[redSide] = "RED";
        plates[otherSide(redSide)] = "BLUE";
        const colors = {};
        colors[redSide] = "red";
        colors[otherSide(redSide)] = "blue";
        return { rule: "One door is red. The other is blue.",
            question: "The exit is NOT behind the red door.",
            plates: plates, colors: colors, answer: otherSide(redSide) };
    }
];

export const memoryQuestions = [
    ["🔑", "🕯️", "📕", "⏰", "🌹", "🎲"],
    ["🧸", "🔔", "📷", "🍎", "🌙", "🎸"],
    ["🌹", "🎲", "🧸", "🔔", "📷", "🍎"],
    ["🎸", "🔑", "🕯️", "📕", "⏰", "🌹"],
    ["📷", "🍎", "🌙", "🎸", "🔑", "🕯️"],
    ["📕", "⏰", "🌹", "🎲", "🧸", "🔔"],
    ["🌙", "🎸", "🔑", "🕯️", "📕", "⏰"],
    ["🎲", "🧸", "🔔", "📷", "🍎", "🌙"],
    ["🕯️", "📕", "⏰", "🌹", "🎲", "🧸"],
    ["🔔", "📷", "🍎", "🌙", "🎸", "🔑"],
    ["⏰", "🌹", "🎲", "🧸", "🔔", "📷"],
    ["🍎", "🌙", "🎸", "🔑", "🕯️", "📕"],
    ["🔑", "📷", "🎲", "🕯️", "🍎", "⏰"],
    ["🧸", "🌙", "🔔", "🎸", "📕", "🌹"],
    ["📕", "🔑", "🌹", "🍎", "🎲", "🌙"],
    ["🎸", "🧸", "⏰", "🔔", "🕯️", "📷"],
    ["🌹", "📷", "🔑", "🌙", "🧸", "📕"],
    ["🍎", "🎲", "🕯️", "🎸", "🔔", "⏰"],
    ["📷", "🌹", "🧸", "🔑", "📕", "🎸"],
    ["🌙", "⏰", "🍎", "🔔", "🎲", "🕯️"]
];

export const wordQuestions = [
    {
        word: "HOLE",
        clue: "The more of me you take away, the bigger I become.",
        difficulty: "easy"
    },
    {
        word: "TOMORROW",
        clue: "I am always a day away, yet I never arrive.",
        accept: ["FUTURE"],
        difficulty: "medium"
    },
    {
        word: "MAP",
        clue: "I have rivers without water, cities without people and roads without travellers.",
        accept: ["ATLAS"],
        difficulty: "medium"
    },
    {
        word: "BREATH",
        clue: "I am lighter than a feather, yet the strongest person cannot hold me for long.",
        accept: ["BREATHE"],
        difficulty: "medium"
    },
    {
        word: "KEYBOARD",
        clue: "I have many keys, yet I open no door. I have a space, yet no room.",
        difficulty: "easy"
    },
    {
        word: "NEEDLE",
        clue: "I have one eye, yet I cannot see. I pull a thread behind me.",
        difficulty: "easy"
    },
    {
        word: "SPONGE",
        clue: "I am full of holes, yet I still hold water.",
        difficulty: "easy"
    },
    {
        word: "TOWEL",
        clue: "The more I dry, the wetter I get.",
        difficulty: "easy"
    },
    {
        word: "COFFIN",
        clue: "The one who makes me does not need me. The one who buys me does not use me. The one who uses me never knows.",
        accept: ["CASKET"],
        difficulty: "hard"
    },
    {
        word: "FIRE",
        clue: "I am not alive, yet I grow. I have no lungs, yet I need air. Water kills me.",
        accept: ["FLAME"],
        difficulty: "medium"
    },
    {
        word: "ICE",
        clue: "I am made of water, but if you put me in water, I disappear.",
        difficulty: "medium"
    },
    {
        word: "STAMP",
        clue: "I travel all around the world while staying in one corner.",
        difficulty: "medium"
    },
    {
        word: "REFLECTION",
        clue: "You can see me in water, yet I never get wet.",
        accept: ["REFLECTIONS"],
        difficulty: "medium"
    },
    {
        word: "MOON",
        clue: "I wear a different face most nights, yet I never leave the sky.",
        difficulty: "easy"
    },
    {
        word: "LIGHTNING",
        clue: "You see me before you hear me, and I am gone before you can point.",
        difficulty: "medium"
    },
    {
        word: "PENCIL",
        clue: "I am dug out of the ground, locked inside wood, and used by almost everybody.",
        accept: ["PENCILS"],
        difficulty: "easy"
    },
    {
        word: "BOTTLE",
        clue: "I have a neck but no head, and a cap but no hair.",
        difficulty: "easy"
    },
    {
        word: "RIVER",
        clue: "I run but never walk. I have a mouth but never speak. I have a bed but never sleep.",
        difficulty: "medium"
    },
    {
        word: "NAME",
        clue: "I belong to you, yet other people use me far more than you do.",
        accept: ["NAMES"],
        difficulty: "medium"
    },
    {
        word: "SILENCE",
        clue: "Say my name and I am gone.",
        difficulty: "hard"
    },
    {
        word: "DARKNESS",
        clue: "The more of me there is, the less you can see.",
        accept: ["DARK"],
        difficulty: "medium"
    },
    {
        word: "TIME",
        clue: "I heal wounds and steal youth, yet nobody has ever held me.",
        difficulty: "medium"
    },
    {
        word: "MEMORY",
        clue: "I am the only proof of your past, yet I can be rewritten without you knowing.",
        accept: ["MEMORIES"],
        difficulty: "hard"
    },
    {
        word: "ANCHOR",
        clue: "I hold the heaviest ships still, yet I live at the bottom of the sea.",
        difficulty: "medium"
    },
    {
        word: "EGG",
        clue: "I have no doors, windows or hinges, yet something golden hides inside me.",
        accept: ["EGGS"],
        difficulty: "easy"
    },
    {
        word: "SMOKE",
        clue: "I rise from the fire without wings, and vanish without leaving a body.",
        difficulty: "medium"
    },
    {
        word: "WIND",
        clue: "You can hear me and feel me but never see me, and I bend the tallest trees.",
        difficulty: "medium"
    },
    {
        word: "INSOMNIA",
        clue: "I steal your sleep without ever entering your room.",
        difficulty: "hard"
    },
    {
        word: "NIGHTMARE",
        clue: "I visit you while you sleep, and the more you fear me, the more real I seem.",
        accept: ["NIGHTMARES", "DREAM"],
        difficulty: "hard"
    },
    {
        word: "SHADOW",
        clue: "I grow tallest just before the light disappears, and then I vanish completely.",
        accept: ["SHADOWS"],
        difficulty: "hard"
    },
    {
        word: "SECRET",
        clue: "I am only worth something while you keep me, and I break the moment you share me.",
        accept: ["SECRETS"],
        difficulty: "hard"
    }
];

export const observationQuestions = [
    {
        scene: "🔔 🔑 🕯️ 📕 🧸 🚪 🌙",
        question: "Which object was NOT present?",
        options: ["🔔", "🌙", "🛎️", "🕯️"],
        answer: "🛎️",
        difficulty: "hard"
    },
    {
        scene: "🗝️ ⏰ 🌹 📷 🪞 🎲 🪑",
        question: "Which object was NOT present?",
        options: ["🪑", "🌹", "🗝️", "🔑"],
        answer: "🔑",
        difficulty: "hard"
    },
    {
        scene: "🕰️ 🕯️ 📗 🧸 🚪 🍏 🎸",
        question: "Which object was NOT present?",
        options: ["⏰", "📗", "🕰️", "🍏"],
        answer: "⏰",
        difficulty: "hard"
    },
    {
        scene: "🥀 🔔 📖 🔦 🧸 🎲 🪞",
        question: "Which object was NOT present?",
        options: ["🎲", "🌹", "🥀", "📖"],
        answer: "🌹",
        difficulty: "medium"
    },
    {
        scene: "🌕 🔒 📷 🕯️ 🪆 🎸 ⏳",
        question: "Which object was NOT present?",
        options: ["🌕", "🔒", "⏳", "🌙"],
        answer: "🌙",
        difficulty: "medium"
    },
    {
        scene: "📕 📘 📙 🔑 🧸 🌹 🚪",
        question: "Which object was NOT present?",
        options: ["📕", "📘", "🌹", "📗"],
        answer: "📗",
        difficulty: "hard"
    },
    {
        scene: "📸 🔔 🕯️ 🎸 🪞 🔓 🪑",
        question: "Which object was NOT present?",
        options: ["📸", "📷", "🔓", "🪑"],
        answer: "📷",
        difficulty: "hard"
    },
    {
        scene: "🪆 🔑 ⏱️ 🌙 🎲 📗 🍎",
        question: "Which object was NOT present?",
        options: ["⏱️", "🍎", "🧸", "🪆"],
        answer: "🧸",
        difficulty: "easy"
    },
    {
        scene: "🔦 🔔 📞 🧸 🌹 📕 🚪",
        question: "Which object was NOT present?",
        options: ["🌹", "📞", "☎️", "🚪"],
        answer: "☎️",
        difficulty: "hard"
    },
    {
        scene: "🍏 🕯️ 🔑 📷 🌙 🛎️ 🎸",
        question: "Which object was NOT present?",
        options: ["🍎", "🔑", "🛎️", "🍏"],
        answer: "🍎",
        difficulty: "medium"
    },
    {
        scene: "🔒 ⏰ 🌷 🪞 🧸 🎲 📻",
        question: "Which object was NOT present?",
        options: ["🔒", "🌷", "📻", "🔓"],
        answer: "🔓",
        difficulty: "medium"
    },
    {
        scene: "🖼️ 🔑 🕯️ 🪑 🔔 🌹 ⏳",
        question: "Which object was NOT present?",
        options: ["🪞", "⏳", "🕯️", "🖼️"],
        answer: "🪞",
        difficulty: "medium"
    },
    {
        scene: "🎻 🧸 📕 🔔 🌙 🔑 🕰️",
        question: "Which object was NOT present?",
        options: ["🧸", "🎸", "🕰️", "🎻"],
        answer: "🎸",
        difficulty: "medium"
    },
    {
        scene: "🌑 🔑 🪆 📷 🕯️ 📺 🍎",
        question: "Which object was NOT present?",
        options: ["🌑", "🌕", "📺", "🍎"],
        answer: "🌕",
        difficulty: "hard"
    },
    {
        scene: "🪟 🔔 🕯️ 🧸 📕 🌹 🎲",
        question: "Which object was NOT present?",
        options: ["🎲", "🪟", "🚪", "🔔"],
        answer: "🚪",
        difficulty: "medium"
    },
    {
        scene: "📖 📗 📘 📙 🕯️ 🔑 🌙",
        question: "Which object was NOT present?",
        options: ["🌙", "📘", "📖", "📕"],
        answer: "📕",
        difficulty: "hard"
    },
    {
        scene: "🔕 ⏰ 🌹 🧸 🪑 📷 🎲",
        question: "Which object was NOT present?",
        options: ["🎲", "🪑", "🔕", "🔔"],
        answer: "🔔",
        difficulty: "medium"
    },
    {
        scene: "🧵 🧩 🃏 🎲 🕯️ 🔑 📻",
        question: "Which object was NOT present?",
        options: ["✂️", "📻", "🃏", "🧵"],
        answer: "✂️",
        difficulty: "easy"
    },
    {
        scene: "📹 🔔 🌹 🪞 ⏰ 🧸 🚪",
        question: "Which object was NOT present?",
        options: ["🎥", "🚪", "📹", "🌹"],
        answer: "🎥",
        difficulty: "hard"
    },
    {
        scene: "🛋️ 🪑 🕯️ 📕 🔑 🌙 🧸",
        question: "Which object was NOT present?",
        options: ["🛏️", "🛋️", "🪑", "🧸"],
        answer: "🛏️",
        difficulty: "medium"
    }
];

export const logicQuestions = [
    {
        question: "1   2   6   24   120   ?",
        options: ["600", "620", "720", "840"],
        answer: "720",
        difficulty: "medium"
    },
    {
        question: "2   6   12   20   30   ?",
        options: ["40", "42", "44", "48"],
        answer: "42",
        difficulty: "easy"
    },
    {
        question: "1   3   7   15   31   ?",
        options: ["47", "55", "62", "63"],
        answer: "63",
        difficulty: "medium"
    },
    {
        question: "3   5   9   17   33   ?",
        options: ["63", "65", "66", "69"],
        answer: "65",
        difficulty: "medium"
    },
    {
        question: "1   2   4   7   11   16   ?",
        options: ["21", "22", "23", "24"],
        answer: "22",
        difficulty: "medium"
    },
    {
        question: "0   1   1   2   4   7   13   ?",
        options: ["20", "21", "24", "26"],
        answer: "24",
        difficulty: "hard"
    },
    {
        question: "10   9   7   4   0   ?",
        options: ["-4", "-5", "-6", "-10"],
        answer: "-5",
        difficulty: "easy"
    },
    {
        question: "2   10   4   20   8   40   ?",
        options: ["16", "32", "48", "80"],
        answer: "16",
        difficulty: "hard"
    },
    {
        question: "3   6   5   10   9   18   ?",
        options: ["16", "17", "19", "36"],
        answer: "17",
        difficulty: "medium"
    },
    {
        question: "1   4   10   22   46   ?",
        options: ["82", "90", "92", "94"],
        answer: "94",
        difficulty: "hard"
    },
    {
        question: "7   9   13   21   37   ?",
        options: ["61", "65", "69", "74"],
        answer: "69",
        difficulty: "medium"
    },
    {
        question: "2   4   12   48   240   ?",
        options: ["960", "1200", "1440", "2400"],
        answer: "1440",
        difficulty: "medium"
    },
    {
        question: "2   12   36   80   150   ?",
        options: ["216", "240", "252", "256"],
        answer: "252",
        difficulty: "hard"
    },
    {
        question: "1   11   21   1211   111221   ?",
        options: ["3112", "211211", "312211", "1112221"],
        answer: "312211",
        difficulty: "hard"
    },
    {
        question: "5   10   20   40   80   ?",
        options: ["120", "140", "160", "200"],
        answer: "160",
        difficulty: "easy"
    },
    {
        question: "1   4   9   16   25   ?",
        options: ["30", "32", "36", "49"],
        answer: "36",
        difficulty: "easy"
    },
    {
        question: "2   3   5   8   13   ?",
        options: ["18", "20", "21", "24"],
        answer: "21",
        difficulty: "medium"
    },
    {
        question: "100   90   81   73   66   ?",
        options: ["58", "60", "62", "65"],
        answer: "60",
        difficulty: "medium"
    },
    {
        question: "3   9   27   81   243   ?",
        options: ["486", "600", "729", "810"],
        answer: "729",
        difficulty: "easy"
    },
    {
        question: "6   11   21   36   56   ?",
        options: ["76", "80", "81", "86"],
        answer: "81",
        difficulty: "hard"
    }
];

export const patternQuestions = [
    {
        pattern: ["▲", "■", "◆", "★", "■", "▲"],
        options: ["▲", "■", "◆", "★", "●"]
    },
    {
        pattern: ["●", "▼", "♥", "●", "▼", "■"],
        options: ["●", "▼", "♥", "■", "★"]
    },
    {
        pattern: ["★", "◆", "▲", "★", "◆", "▼"],
        options: ["★", "◆", "▲", "▼", "●"]
    },
    {
        pattern: ["■", "♥", "●", "■", "♥", "▲"],
        options: ["■", "♥", "●", "▲", "◆"]
    },
    {
        pattern: ["▼", "★", "◆", "▼", "★", "■"],
        options: ["▼", "★", "◆", "■", "♥"]
    },
    {
        pattern: ["●", "▲", "♥", "●", "▲", "★"],
        options: ["●", "▲", "♥", "★", "■"]
    },
    {
        pattern: ["◆", "■", "▼", "◆", "■", "♥"],
        options: ["◆", "■", "▼", "♥", "▲"]
    },
    {
        pattern: ["▲", "★", "●", "▲", "★", "◆"],
        options: ["▲", "★", "●", "◆", "▼"]
    },
    {
        pattern: ["♥", "▼", "■", "♥", "▼", "★"],
        options: ["♥", "▼", "■", "★", "●"]
    },
    {
        pattern: ["●", "◆", "▲", "●", "◆", "♥"],
        options: ["●", "◆", "▲", "♥", "■"]
    },
    {
        pattern: ["■", "▲", "★", "■", "▲", "♥"],
        options: ["■", "▲", "★", "♥", "●"]
    },
    {
        pattern: ["◆", "●", "▼", "◆", "●", "★"],
        options: ["◆", "●", "▼", "★", "▲"]
    },
    {
        pattern: ["▼", "♥", "▲", "▼", "♥", "◆"],
        options: ["▼", "♥", "▲", "◆", "■"]
    },
    {
        pattern: ["★", "■", "●", "★", "■", "▼"],
        options: ["★", "■", "●", "▼", "♥"]
    },
    {
        pattern: ["♥", "◆", "▲", "♥", "◆", "●"],
        options: ["♥", "◆", "▲", "●", "★"]
    },
    {
        pattern: ["▲", "▼", "■", "▲", "▼", "★"],
        options: ["▲", "▼", "■", "★", "♥"]
    },
    {
        pattern: ["●", "★", "♥", "●", "★", "▲"],
        options: ["●", "★", "♥", "▲", "◆"]
    },
    {
        pattern: ["◆", "▼", "●", "◆", "▼", "■"],
        options: ["◆", "▼", "●", "■", "♥"]
    },
    {
        pattern: ["■", "♥", "▼", "■", "♥", "●"],
        options: ["■", "♥", "▼", "●", "▲"]
    },
    {
        pattern: ["▲", "◆", "★", "▲", "◆", "♥"],
        options: ["▲", "◆", "★", "♥", "●"]
    }
];


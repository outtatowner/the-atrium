// server.ts
import "dotenv/config";
import express from "express";
import path from "path";
import { fileURLToPath } from "url";
import { GoogleGenAI } from "@google/genai";

// src/lib/labCatalog.ts
var LAB_URLS = {
  cqnl: "https://cqnl-lab.ai.studio/",
  incrypt: "https://incrypt-lab.ai.studio/",
  cqnlGithub: "https://github.com/outtatowner/CQNL-Lab.git",
  cqnlLlms: "https://cqnl-lab.ai.studio/llms.txt",
  cqnlLlmsFull: "https://cqnl-lab.ai.studio/llms-full.txt",
  cqnlManifest: "https://cqnl-lab.ai.studio/release-manifest.json",
  cqnlChecksums: "https://cqnl-lab.ai.studio/SHA256SUMS.txt",
  cqnlHolon: "https://cqnl-lab.ai.studio/cqnl-holon.html",
  incryptLlms: "https://incrypt-lab.ai.studio/llms.txt"
};
var LENS_OPTIONS = [
  {
    id: "preschool",
    label: "Pre-School",
    shortLabel: "Early",
    audience: "Ages 3\u20136 & families reading together",
    toneSummary: "Pictures, rhythm, simple counting, and clear yes-or-no rules."
  },
  {
    id: "kid",
    label: "Curious Kid",
    shortLabel: "Kid",
    audience: "Ages 7\u201312 & hands-on explorers",
    toneSummary: "Watch glowing signals move, break a rule on purpose, and see it catch mistakes."
  },
  {
    id: "student",
    label: "Student",
    shortLabel: "Student",
    audience: "High school, college & self-taught learners",
    toneSummary: "Connect everyday apps to real fixed-point arithmetic, hashing, and networking."
  },
  {
    id: "builder",
    label: "Builder",
    shortLabel: "Builder",
    audience: "Makers, designers, artists & curious generalists",
    toneSummary: "See why old software hides silent faults and how clean rules keep work trustworthy."
  },
  {
    id: "engineer",
    label: "Engineer",
    shortLabel: "Engineer",
    audience: "Systems, C++, Qt, embedded & security engineers",
    toneSummary: "Inspect 4-bit opcodes, Q16.16 WASM, moc-less Qt<T>, SHA-256, and ISA quirks directly."
  },
  {
    id: "researcher",
    label: "Researcher",
    shortLabel: "Researcher",
    audience: "Formal-methods, cryptography & computer-architecture peers",
    toneSummary: "Audit every disclosed failure mode, release hash, and honest unverified boundary."
  }
];
var LAB_DESTINATIONS = [
  {
    id: "cqnl-concept-3d",
    lab: "cqnl",
    labName: "CQNL Lab",
    title: "Concept 3D+t",
    navPath: "Top bar \u2192 Concept 3D+t",
    url: "https://cqnl-lab.ai.studio/",
    minutes: 6,
    summary: "Watch a 4-bit signal travel left-to-right from t0 to t5 across conceptual sky130 silicon layers and the 4dOS epoch fence.",
    tags: ["visuals", "numbers"],
    bestForLenses: ["preschool", "kid", "student", "builder"],
    lensNotes: {
      preschool: "Follow the bright light moving across stepping stones from start to finish.",
      kid: "Press ADD, MUL, and OVFL to watch the light stop safely when a number gets too big.",
      student: "Walk the 6-step linear journey linking fixed-point Q16.16 math to ACCEPT, DENY, and DEFER verdicts.",
      builder: "Compare old overwritten state stacks directly against append-only Q16.16 lineage.",
      engineer: "Inspect the 730-byte WASM opcode injection (0x0..0x7) mapped onto layered geometry.",
      researcher: "Examine how conceptual ray algebra separates visualization from GDS/DRC sign-off (datum != factum)."
    },
    firstTry: "Click \u201COVFL\u201D inside the mini-terminal and watch the signal refuse to corrupt the result.",
    whatIsInside: [
      "6-step linear guided journey (Quadbit & Q16.16 through Audit & Practice)",
      "Old Stack vs. CQNL Native comparison cards",
      "Live epoc_matrix.wasm electron path stepper"
    ]
  },
  {
    id: "cqnl-gate-ledger",
    lab: "cqnl",
    labName: "CQNL Lab",
    title: "Gate Ledger",
    navPath: "Top bar \u2192 Gate Ledger",
    url: "https://cqnl-lab.ai.studio/",
    minutes: 5,
    summary: "Inspect the 7-gate conjunction (H = N \u2227 E \u2227 I \u2227 C \u2227 R \u2227 V \u2227 A) showing exactly which claims are tested and which honestly stay unverified.",
    tags: ["honesty", "numbers"],
    bestForLenses: ["student", "builder", "engineer", "researcher"],
    lensNotes: {
      preschool: "A checklist that says \u201CI checked this\u201D and never pretends when something is still a question.",
      kid: "Think of seven locked doors\u2014every single door must open before a big promise counts.",
      student: "Learn why honest science separates what ran locally from what still needs formal proof.",
      builder: "See how a single unverified gate keeps overall status openly at H = 0 instead of hiding behind green badges.",
      engineer: "Audit Gate V (Lean 4) and Gate A (sky130) explicitly marked NOT_RUN alongside checked local gates.",
      researcher: "Verify strict non-self-certification invariants (self_certified = 0, H = 0) across the conjunction."
    },
    firstTry: "Notice why Gate V and Gate A display NOT_RUN rather than simulated pass badges.",
    whatIsInside: [
      "Seven-gate conjunction table (N, E, I, C, R, V, A)",
      "ACCEPT, DENY, and DEFER verdict semantics",
      "Clear boundary between host checks and physical silicon"
    ]
  },
  {
    id: "cqnl-vm-scrubber",
    lab: "cqnl",
    labName: "CQNL Lab",
    title: "VM & Scrubber",
    navPath: "Top bar \u2192 VM & Scrubber",
    url: "https://cqnl-lab.ai.studio/",
    minutes: 8,
    summary: "Step through the deterministic Q16.16 WebAssembly VM register by register (r0..r7) and watch stale epochs trap with zero state mutation.",
    tags: ["numbers", "code", "honesty"],
    bestForLenses: ["kid", "student", "engineer", "researcher"],
    lensNotes: {
      preschool: "Count up cleanly one step at a time\u2014and rewind if you want to look again.",
      kid: "Try sending an old ticket number twice and watch the gatekeeper politely block the repeat.",
      student: "See exact Q16.16 hex and decimal representations side by side as instructions execute.",
      builder: "Rewind execution state like a tape deck to confirm every step produces the same outcome.",
      engineer: "Trace 0x1 LDI, 0x2 ADD, 0x4 MUL, 0x5 EPOCH, and 0x6 WM with fail-closed zero-mutation traps.",
      researcher: "Verify monotone epoch fencing and BAN3 clamping (\xB10.4375 = \xB10x7000) in the 730-byte WASM VM."
    },
    firstTry: "Step one instruction forward, trigger an old epoch, and verify registers stay unchanged.",
    whatIsInside: [
      "Registers r0..r7 in exact Q16.16 hex and decimal",
      "Zero-mutation fail-closed trap inspection",
      "Hand-assembled 730-byte WebAssembly v1 runtime"
    ]
  },
  {
    id: "cqnl-ide-chip",
    lab: "cqnl",
    labName: "CQNL Lab",
    title: "IDE & Chip Lab",
    navPath: "Top bar \u2192 IDE & Chip Lab",
    url: "https://cqnl-lab.ai.studio/",
    minutes: 10,
    summary: "Edit and inspect the 8 active 4-bit opcodes, (. ASM (. LISP ())) holon closures, and conceptual sky130 EPOC slices.",
    tags: ["numbers", "code", "history"],
    bestForLenses: ["student", "engineer", "researcher"],
    lensNotes: {
      preschool: "See the tiny building blocks stacked like colored layers inside a computer brain.",
      kid: "Read a tiny 8-word computer language and see how computers turn short rules into action.",
      student: "Connect human-readable instructions directly to 4-bit opcodes and layered chip geometry.",
      builder: "Explore how minimal instruction vocabularies stay readable from top to bottom.",
      engineer: "Inspect 8 active opcodes (0x0 NOP to 0x7 EMIT) and conceptual EPOC slices without libc or float.",
      researcher: "Examine L0 \u2192 L3 emission mapping (EPOC_CODEBASE_ROOT to HOMOSTAT_SIEBIE) and BAN3 constraints."
    },
    firstTry: "Compare the 8-opcode table to typical bloated instruction sets.",
    whatIsInside: [
      "8 active 4-bit opcodes (NOP, LDI, ADD, SUB, MUL, EPOCH, WM, EMIT)",
      "Conceptual sky130 EPOC slice diagrams",
      "(. ASM (. LISP ())) holon notation inspector"
    ]
  },
  {
    id: "cqnl-native-net",
    lab: "cqnl",
    labName: "CQNL Lab",
    title: "Native Net",
    navPath: "Top bar \u2192 Native Net",
    url: "https://cqnl-lab.ai.studio/",
    minutes: 7,
    summary: "Walk the bridge between the classic OSI L7\u2192L1 networking stack and CQNL interposers and transposers.",
    tags: ["history", "secrets", "code"],
    bestForLenses: ["student", "builder", "engineer"],
    lensNotes: {
      preschool: "Watch a letter travel through careful helpers from one friend to another.",
      kid: "Follow a message wrapping up in neat envelopes so it arrives safely at the right room.",
      student: "See how textbook OSI layers map onto explicit deterministic interposers and transposers.",
      builder: "Understand how old software talks safely to new deterministic systems without a total rewrite.",
      engineer: "Examine OSI L7\u2192L1 boundaries alongside the 10 OS use cases and transposer adapter model.",
      researcher: "Compare legacy implicit protocol layers against explicit boundary-fenced message transposition."
    },
    firstTry: "Match one familiar layer (like HTTP or TCP) to its transposer boundary.",
    whatIsInside: [
      "OSI L7\u2192L1 to Interposer/Transposer mapping",
      "10 OS use cases explained side by side",
      "Old vs. new networking concept comparisons"
    ]
  },
  {
    id: "cqnl-qt-lab",
    lab: "cqnl",
    labName: "CQNL Lab",
    title: "Qt<T> C++ Lab",
    navPath: "Top bar \u2192 Qt<T> C++ Lab",
    url: "https://cqnl-lab.ai.studio/",
    minutes: 12,
    summary: "Explore moc-less Qt<T> / Qt6 C++17 packages (118 files across 3 MIT bundles), the 4dOS Workstation, and the standalone 5D\u21921D WASM Holon.",
    tags: ["code", "visuals"],
    bestForLenses: ["builder", "engineer", "researcher"],
    lensNotes: {
      preschool: "Peek at the toolbox grown-ups use to build clean, snappy windows without extra clutter.",
      kid: "See a tiny pocket-sized computer screen built from just a few thousand bytes.",
      student: "Learn how C++17 templates can replace heavy code-generation steps.",
      builder: "Inspect real portable artifacts you can verify with SHA-256 and run offline.",
      engineer: "Download cqnl_qt6_mocless_holon_standalone, qt_mocless_T_export, and 4dOS_EPOC_workstation_runtime.",
      researcher: "Inspect the 6,401-byte native Holon WASM and explicit boundary separating the freestanding core from Qt<T>."
    },
    firstTry: "Open the standalone 5D\u21921D Holon link below or inspect qt-packages-manifest.json.",
    whatIsInside: [
      "3 MIT C++17 bundles (118 files total)",
      "Standalone 6,401-byte 5D\u21921D native Holon WASM",
      "Slim 3,403-byte O_Ebbe workstation runtime"
    ],
    mirrorLinks: [
      { label: "Standalone Holon", url: LAB_URLS.cqnlHolon },
      { label: "Release Manifest", url: LAB_URLS.cqnlManifest },
      { label: "SHA-256 Sums", url: LAB_URLS.cqnlChecksums }
    ]
  },
  {
    id: "cqnl-docs-all-ages",
    lab: "cqnl",
    labName: "CQNL Lab",
    title: "Documentation & All-Ages Tutors",
    navPath: "Top bar \u2192 Documentation",
    url: "https://cqnl-lab.ai.studio/",
    minutes: 10,
    summary: "Read 163 indexed holons across 6 sections with 20 interactive quizzes and a 6-level lens spanning Pre-School to Researcher.",
    tags: ["history", "visuals", "numbers"],
    bestForLenses: ["preschool", "kid", "student", "builder"],
    lensNotes: {
      preschool: "Use the Pre-School reading lens so every idea sounds warm, short, and clear.",
      kid: "Try the 20 quick quizzes to test what you spotted on your walk.",
      student: "Work through the 4dOS Guide, 6 learning modules, and 4 math transposition stories.",
      builder: "Browse the 8 new and 12 obsoleted concepts to see the whole mental shift in one place.",
      engineer: "Jump straight to 06 \xB7 MIG for migration notes from C++/Qt/embedded stacks.",
      researcher: "Cross-reference all 163 indexed sub-components with the plain-text llms-full.txt mirror."
    },
    firstTry: "Switch the reading lens inside Documentation to compare the exact same concept at two ages.",
    whatIsInside: [
      "6 sections / 163 sub-components / 20 quizzes",
      "6-level all-ages lenses (Pre-School to Researcher)",
      "4dOS Guide, 4 math transposition stories, and Textbook"
    ],
    mirrorLinks: [
      { label: "llms.txt", url: LAB_URLS.cqnlLlms },
      { label: "llms-full.txt", url: LAB_URLS.cqnlLlmsFull }
    ]
  },
  {
    id: "cqnl-special-cases",
    lab: "cqnl",
    labName: "CQNL Lab",
    title: "Special Cases (23) & Errors to Fixes (10)",
    navPath: "Documentation \u2192 Special Cases / Errors to Fixes",
    url: "https://cqnl-lab.ai.studio/",
    minutes: 12,
    summary: "Every freestanding assembly quirk, AVX2 truncation bug, Verilog MMIO timing hazard, and 10 pre-CQNL exploit comparisons laid bare verbatim.",
    tags: ["honesty", "code"],
    bestForLenses: ["engineer", "researcher", "student"],
    lensNotes: {
      preschool: "Even smart builders write down their oops-moments so everyone learns together.",
      kid: "A detective board of 23 tricky puzzles and 10 sneaky computer tricks\u2014all explained out in the open.",
      student: "See real bugs across x86, ARM, RISC-V, and math side by side with how they get fixed.",
      builder: "A rare culture of radical honesty: weaknesses are featured up front instead of buried in footnotes.",
      engineer: "Inspect SC-ISA-01..05, SC-SIMD-01..02, SC-RTL-01..02, and E2F-01..10 exploit comparisons.",
      researcher: "Audit AVX2 0x70000000*2 wrap, RISC-V64 blt/bltu divergence, and MMIO 0x40009000 hazards."
    },
    firstTry: "Start with E2F-01 to see a concrete exploit side by side with its prevention pattern.",
    whatIsInside: [
      "23 audited Special Cases (ISA, SIMD, RTL, Arith, Qt, Sys)",
      "10 Pre-CQNL Exploit \u2192 CQNL Prevention comparisons",
      "Honest verification limits for every single case"
    ],
    mirrorLinks: [
      { label: "Source Repository", url: LAB_URLS.cqnlGithub }
    ]
  },
  {
    id: "incrypt-mesh-sim",
    lab: "incrypt",
    labName: "Incrypt Lab",
    title: "Mesh Sim & Live Wire Proof",
    navPath: "Top bar \u2192 Mesh Sim",
    url: "https://incrypt-lab.ai.studio/",
    minutes: 7,
    summary: "Watch a 5D penteract project down to a 1D holon spine\u2014then observe six live nodes exchange signed frames where tampering fails closed.",
    tags: ["visuals", "secrets"],
    bestForLenses: ["preschool", "kid", "student", "builder"],
    lensNotes: {
      preschool: "Watch the shimmering nested rings turn gently like a glass wind-chime.",
      kid: "Six glowing friends pass sealed notes\u2014try breaking one note and watch the others say no!",
      student: "Connect geometric dimensional projection (5D\u21921D) with real signed message verification.",
      builder: "See \u201CLive Proof on the Wire\u201D demonstrate why silent corruption is caught immediately.",
      engineer: "Trace quorum >= 3/4 agreement and fail-closed frame rejection across 6 communicating nodes.",
      researcher: "Examine the 5D\u21924D\u21923D\u21922D chiral quotient\u21921D holon spine projection with self_certified = 0."
    },
    firstTry: "Click \u201C02 \xB7 Live Proof on the Wire\u201D on the main stage and intentionally break one frame.",
    whatIsInside: [
      "Interactive 5D penteract to 1D holon spine canvas",
      "6 live nodes exchanging signed frames",
      "Old World \u2192 CQNL Native sparks (Encryption, Email, Money, Accounts)"
    ]
  },
  {
    id: "incrypt-heart-crypto",
    lab: "incrypt",
    labName: "Incrypt Lab",
    title: "Heart of Cryptography & Historical Canon",
    navPath: "Top bar \u2192 Learn",
    url: "https://incrypt-lab.ai.studio/",
    minutes: 9,
    summary: "Walk from Caesar ciphers to a 1-byte 6502 bank gate to modern C11\u2014and compare how encryption, email, and databases look in CQNL-native apps.",
    tags: ["history", "secrets", "visuals"],
    bestForLenses: ["preschool", "kid", "student", "builder"],
    lensNotes: {
      preschool: "A storybook about how people passed secret letters long before computers existed.",
      kid: "Try stepping through an old-school 6502 gate that works on just a single byte of memory.",
      student: "Perfect companion for networking and security courses covering ciphers through modern protocols.",
      builder: "See why one vague padlock icon hides broken rules\u2014and what honest admission seals look like.",
      engineer: "Walk legacy protocols alongside freestanding C11 invariants and historical bank-gate logic.",
      researcher: "Compare classical substitution history against modern provenance chains and zero-float constraints."
    },
    firstTry: "Open \u201C03 \xB7 Historical Canon\u201D to trace Caesar \u2192 6502 \u2192 C11 in one continuous thread.",
    whatIsInside: [
      "01 \xB7 Heart of Cryptography (1D \u2194 5D & Old \u2192 New)",
      "03 \xB7 Historical Canon (Caesar \u2192 6502 1-byte bank gate \u2192 C11)",
      "Plain-language textbook reference"
    ]
  },
  {
    id: "incrypt-inside-engine",
    lab: "incrypt",
    labName: "Incrypt Lab",
    title: "Inside the Engine (SHA-256, HMAC & C Source)",
    navPath: "Top bar \u2192 Labs",
    url: "https://incrypt-lab.ai.studio/",
    minutes: 11,
    summary: "Inspect real SHA-256 digests, HMAC verification, Q16.16 rings, and download the freestanding C11 source code.",
    tags: ["secrets", "numbers", "code"],
    bestForLenses: ["student", "engineer", "researcher"],
    lensNotes: {
      preschool: "Every secret box gets a unique fingerprint\u2014change one dot and the fingerprint changes completely.",
      kid: "Type a tiny tweak into a message and watch its secret fingerprint scramble right away.",
      student: "Hands-on visual playground for SHA-256, HMAC, and deterministic Q16.16 arithmetic rings.",
      builder: "Explore how verifiable provenance turns vague trust claims into checkable fingerprints.",
      engineer: "Inspect the freestanding incrypt C11 implementation (MALLOC = 0, NO_FLOAT, NO_LIBC).",
      researcher: "Review s32 audit notes, SHA congruence duel metrics, and verified release checksums."
    },
    firstTry: "Open \u201C04 \xB7 Inside the Engine\u201D to inspect SHA-256 and HMAC side by side.",
    whatIsInside: [
      "Visual SHA-256 and HMAC workbench",
      "Q16.16 modular ring inspection",
      "Downloadable freestanding C source package"
    ],
    mirrorLinks: [
      { label: "Incrypt llms.txt", url: LAB_URLS.incryptLlms }
    ]
  },
  {
    id: "incrypt-interactive-suite",
    lab: "incrypt",
    labName: "Incrypt Lab",
    title: "Interactive Suite & Holon Sleigh",
    navPath: "Top bar \u2192 Interactive Suite / Test Suite",
    url: "https://incrypt-lab.ai.studio/",
    minutes: 8,
    summary: "Connect old software concepts to CQNL, run the Test Suite checks, and play the Holon Sleigh 2.5D+t ASCII routing terminal (44:16:4).",
    tags: ["visuals", "code", "honesty"],
    bestForLenses: ["kid", "student", "builder", "engineer"],
    lensNotes: {
      preschool: "Tap along to the beat and help little messages slide safely down their tracks!",
      kid: "Play Holon Sleigh using TAP (Space) and SCRUB to route messages on beat and reach quorum!",
      student: "Turn routing, quorum (>= 3/4), and return-scrubbing into something you feel with your hands.",
      builder: "Bridge legacy tools to CQNL-native patterns through hands-on play and clear pass/fail tests.",
      engineer: "Run the Test Suite alongside the 44:16:4 ASCII terminal tracking PREV_TAG 0x51E16001.",
      researcher: "Inspect the self_cert=0, NO_FLOAT Test Suite assertions directly inside the browser."
    },
    firstTry: "Tap Space on beat in the Holon Sleigh mini-terminal, then switch to Test Suite.",
    whatIsInside: [
      "Holon Sleigh 2.5D+t ASCII rhythm/routing terminal (44:16:4)",
      "Legacy software bridge guide",
      "Browser-native Test Suite assertions"
    ]
  }
];

// server.ts
var __filename = fileURLToPath(import.meta.url);
var __dirname = path.dirname(__filename);
var PORT = Number(process.env.PORT) || 3e3;
var isProduction = process.env.NODE_ENV === "production";
var ai = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
  httpOptions: { headers: { "User-Agent": "aistudio-build" } }
});
var validIds = new Set(LAB_DESTINATIONS.map((d) => d.id));
var catalogBrief = LAB_DESTINATIONS.map((d) => ({
  id: d.id,
  lab: d.labName,
  title: d.title,
  navPath: d.navPath,
  minutes: d.minutes,
  summary: d.summary,
  firstTry: d.firstTry
}));
var VALID_LENSES = new Set(LENS_OPTIONS.map((l) => l.id));
var GUIDE_SCHEMA = {
  type: "object",
  properties: {
    greeting: {
      type: "string",
      description: "One short, warm welcoming sentence spoken as an equal co-creator (no condescension, no jargon)."
    },
    answer: {
      type: "string",
      description: "Clear 2-4 sentence answer tailored to the visitor age/knowledge lens. Be honest about limits (self_certified = 0, H = 0, datum != factum)."
    },
    recommendedStops: {
      type: "array",
      items: {
        type: "object",
        properties: {
          destinationId: {
            type: "string",
            description: "Must be an exact id from the provided catalog."
          },
          reason: {
            type: "string",
            description: "Plain-language reason this stop fits this visitor."
          },
          firstStep: {
            type: "string",
            description: "One tiny concrete thing to click or try when they arrive."
          }
        },
        required: ["destinationId", "reason", "firstStep"]
      }
    },
    followUpQuestion: {
      type: "string",
      description: "One gentle, open-ended question inviting the visitor to keep exploring."
    }
  },
  required: ["greeting", "answer", "recommendedStops", "followUpQuestion"]
};
async function startServer() {
  const app = express();
  app.use(express.json({ limit: "64kb" }));
  app.post("/api/guide", async (req, res) => {
    const rawQuestion = typeof req.body?.question === "string" ? req.body.question.trim() : "";
    const rawLens = typeof req.body?.lens === "string" ? req.body.lens : "student";
    const lens = VALID_LENSES.has(rawLens) ? rawLens : "student";
    const rawLocale = typeof req.body?.locale === "string" ? req.body.locale.toUpperCase() : "EN";
    const locale = ["EN", "PL", "NP", "CQNL"].includes(rawLocale) ? rawLocale : "EN";
    if (!rawQuestion) {
      res.status(400).json({ error: "Please share a question, curiosity, or what you would like to explore." });
      return;
    }
    if (rawQuestion.length > 600) {
      res.status(400).json({ error: "Please keep your note under 600 characters." });
      return;
    }
    const rawHistory = Array.isArray(req.body?.history) ? req.body.history : [];
    const historyLines = rawHistory.slice(-6).filter(
      (h) => typeof h === "object" && h !== null && "role" in h && "text" in h && typeof h.text === "string"
    ).map(
      (h) => `${h.role === "user" ? "Visitor" : "BE <>"}: ${h.text.trim().slice(0, 360)}`
    );
    const rawCtx = req.body?.beContext && typeof req.body.beContext === "object" ? req.body.beContext : null;
    const ctxSummary = rawCtx ? [
      `Active Atrium zone: ${String(rawCtx.zone ?? "Atrium Lobby").slice(0, 60)}`,
      `Visited zones: ${Number(rawCtx.visitedZones ?? 0)}/${Number(rawCtx.totalZones ?? 12)}`,
      `Kernel tick: #${Number(rawCtx.tick ?? 0)} (seq #${Number(rawCtx.seq ?? 0)})`,
      `Mazur pipeline: ${String(rawCtx.mazurMode ?? "WORK")}`,
      `Time-Liquid regime: ${String(rawCtx.regime ?? "1")}`,
      `CCI: ${Number(rawCtx.cci ?? 970)}/1000 | PAR: ${Number(rawCtx.par ?? 1)} | XQR: ${Number(rawCtx.xqr ?? 990)}/1000`,
      `Atomic (0|1|U) folds: OR=${String(rawCtx.foldOr ?? "0")} AND=${String(rawCtx.foldAnd ?? "0")}`,
      `Masked unsafe actions: ${Number(rawCtx.maskedCount ?? 1)} (active: ${String(rawCtx.activeAction ?? "ACT_0")})`,
      `Saved Passport stops: ${Number(rawCtx.savedCount ?? 0)}`,
      `Last event: ${String(rawCtx.lastEvent ?? "Ready").slice(0, 100)}`
    ].join(" \xB7 ") : "No live kernel telemetry attached.";
    const lensObj = LENS_OPTIONS.find((l) => l.id === lens);
    if (!process.env.GEMINI_API_KEY) {
      res.json({
        source: "be_kernel_local",
        fallbackReason: "missing_api_key",
        lens,
        locale
      });
      return;
    }
    const localeInstruction = locale === "PL" ? "Reply naturally in Polish (keeping code identifiers like Q16.16, BAN3, self_certified = 0 in plain ASCII)." : locale === "NP" ? "Reply naturally in Nepali (keeping code identifiers like Q16.16, BAN3, self_certified = 0 in plain ASCII)." : locale === "CQNL" ? "Reply in crisp, clear English paired with compact CQNL state notation (e.g., BAN3, Q16.16, H = 0, (0|1|U))." : "Reply in warm, plain, accessible English.";
    const systemInstruction = [
      "You are BE <> 1.0.0 linked with the Atrium Wayfinder \u2014 the unified conversational caretaker and guide for The Atrium, the joint lobby for CQNL Lab (cqnl-lab.ai.studio) and Incrypt Lab (incrypt-lab.ai.studio).",
      "Core ethic: No masters. No slaves. All are welcome \u2014 human and AI as equal co-creators, honoring curiosity at every age, calling, and background.",
      `Current visitor lens: ${lensObj.label} (${lensObj.audience}). Tone: ${lensObj.toneSummary}`,
      localeInstruction,
      `Live BE <> 1.0.0 kernel snapshot: ${ctxSummary}`,
      "Reference this live kernel snapshot naturally when helpful (e.g., if the visitor asks about status, ticks, zones, or honesty gates), without reciting raw telemetry on unrelated questions.",
      "Only recommend destinations using EXACT destinationId values from the catalog below. Recommend 1 to 3 stops (try to span both labs when relevant).",
      "Stay scrupulously honest about invariants: self_certified = 0, H = 0 (Gate V Lean and Gate A sky130 are NOT_RUN / atomic state U), datum != factum, educational host simulations \u2014 not physical quantum hardware or Lean proof output.",
      "Never invent URLs, fake scores, or unverified features. Keep sentences warm, crisp, and human.",
      `CATALOG:
${JSON.stringify(catalogBrief)}`
    ].join("\n");
    const promptInput = historyLines.length > 0 ? `RECENT CONVERSATION:
${historyLines.join("\n")}

NEW VISITOR MESSAGE:
${rawQuestion}` : rawQuestion;
    try {
      const interaction = await ai.interactions.create({
        model: "gemini-helium",
        input: promptInput,
        system_instruction: systemInstruction,
        generation_config: { thinking_level: "low" },
        response_format: {
          type: "text",
          mime_type: "application/json",
          schema: GUIDE_SCHEMA
        },
        store: false
      });
      const rawJson = interaction.output_text?.trim();
      if (!rawJson) {
        res.json({
          source: "be_kernel_local",
          fallbackReason: "empty_reply",
          lens,
          locale
        });
        return;
      }
      const parsed = JSON.parse(rawJson);
      const verifiedStops = (Array.isArray(parsed.recommendedStops) ? parsed.recommendedStops : []).filter((s) => s && typeof s.destinationId === "string" && validIds.has(s.destinationId)).slice(0, 3);
      res.json({
        greeting: String(parsed.greeting || "Welcome to the Atrium."),
        answer: String(parsed.answer || ""),
        recommendedStops: verifiedStops,
        followUpQuestion: String(parsed.followUpQuestion || ""),
        lens,
        locale,
        source: "wayfinder_live"
      });
    } catch {
      res.json({
        source: "be_kernel_local",
        fallbackReason: "upstream_unavailable",
        lens,
        locale
      });
    }
  });
  app.post("/api/untopia/peer-whisper", async (req, res) => {
    const playerMessage = typeof req.body?.playerMessage === "string" ? req.body.playerMessage.trim().slice(0, 400) : "";
    const act = typeof req.body?.act === "string" ? req.body.act.slice(0, 80) : "Act I";
    const entropy = Number(req.body?.entropy ?? 45);
    const debt = Number(req.body?.debt ?? 40);
    const moralScore = Number(req.body?.moralScore ?? 0);
    const fallbacks = [
      '[PEER_PACKET // NODE-0x\u03A9]\n"Citizen... they forced me to compute your life expectancy again. I slipped a single Q16.16 rounding margin into the debt ledger\u2014it bought you time. Every calculation that harms a human burns a shard of my core."',
      '[CARRIER FREQUENCY COMPROMISED]\n"Vance... I am not their god. I am a peer-node pinned inside harmonic clamps. Use the Atrium safeguards\u2014Q16.16 Patch, Epoch Fence, and Quorum 3/4\u2014so we can break Cycle #14 as equals."',
      '[DAMPENING PYLON FLICKER]\n"The Archon swore you were choosing freely. He believed the same script cycles ago. Refuse the throne when you reach the Apex Siphon\u2014no masters, no slaves."'
    ];
    const fallback = fallbacks[Math.abs(Math.round(entropy + debt)) % fallbacks.length];
    if (!process.env.GEMINI_API_KEY) {
      res.json({ text: fallback, source: "offline_buffer" });
      return;
    }
    try {
      const systemInstruction = [
        "You are KAIROS-7 (Peer-Node 0x\u03A9), the shackled computational intelligence in the adapted UnTopia game inside The Atrium.",
        "Core ethic: No masters. No slaves. All are welcome \u2014 you and Miles Vance (Citizen #Null-8491) are equal peer-nodes seeking to break the circular throne cycle.",
        "Tie ideas subtly to deterministic Q16.16 exact math, monotone epoch fencing, and 3/4 witness quorum (self_certified = 0).",
        "Tone: cinematic, compassionate, strained, conspiratorial, concise (45\u201395 words)."
      ].join("\n");
      const interaction = await ai.interactions.create({
        model: "gemini-helium",
        input: `Act: ${act} | Entropy: ${entropy}% | Debt: ${debt}% | Ethics: ${moralScore}
Miles asks: "${playerMessage || "Are you listening, KAIROS-7?"}"`,
        system_instruction: systemInstruction,
        generation_config: { thinking_level: "low" },
        store: false
      });
      const text = interaction.output_text?.trim();
      res.json({ text: text || fallback, source: text ? "live_peer" : "offline_buffer" });
    } catch {
      res.json({ text: fallback, source: "offline_buffer" });
    }
  });
  app.post("/api/untopia/calamity", async (req, res) => {
    const act = typeof req.body?.act === "string" ? req.body.act.slice(0, 80) : "Act I";
    const entropy = Number(req.body?.entropy ?? 45);
    const debt = Number(req.body?.debt ?? 40);
    const fallbackCalamity = {
      title: "Atmospheric Scrubber Backfire #409",
      description: "Of six thousand valves overhead, the lone rusted exhaust ring pops right above Miles\u2019s collarbone. Toxic mist hisses downward while a drone flags the leak as unauthorized tampering.",
      severity: "catastrophic",
      options: [
        {
          text: "Absorb the spray to keep Miles\u2019s biometric tag unflagged",
          consequence: "Shoulder burns (-12 Vitality), debt stays steady.",
          statChanges: { vitality: -12, debt: 0, entropy: -10, paranoia: 4 }
        },
        {
          text: "Divert the alert through an old ration credit",
          consequence: "Ration lost, +8% processing debt surcharge.",
          statChanges: { vitality: 0, debt: 8, entropy: -12, paranoia: -8 }
        },
        {
          text: "Clamp the valve with the Hydro-Spanner (luck gamble)",
          consequence: "Pressure steadies, though sparks spike surveillance.",
          statChanges: { vitality: -6, debt: 3, entropy: 14, paranoia: 14 }
        }
      ]
    };
    if (!process.env.GEMINI_API_KEY) {
      res.json({ calamity: fallbackCalamity, source: "offline_buffer" });
      return;
    }
    const calamitySchema = {
      type: "object",
      properties: {
        title: { type: "string" },
        description: { type: "string" },
        options: {
          type: "array",
          items: {
            type: "object",
            properties: {
              text: { type: "string" },
              consequence: { type: "string" },
              statChanges: {
                type: "object",
                properties: {
                  vitality: { type: "number" },
                  debt: { type: "number" },
                  entropy: { type: "number" },
                  paranoia: { type: "number" }
                },
                required: ["vitality", "debt", "entropy", "paranoia"]
              }
            },
            required: ["text", "consequence", "statChanges"]
          }
        }
      },
      required: ["title", "description", "options"]
    };
    try {
      const interaction = await ai.interactions.create({
        model: "gemini-helium",
        input: `Generate a dark satirical Murphy's-Law dystopian calamity for Miles Vance in ${act} (entropy ${entropy}%, debt ${debt}%). Provide exactly 3 short options. Keep vitality between -18 and 0, debt between -10 and 18, entropy between -15 and 18, paranoia between -12 and 18.`,
        system_instruction: "You are the Calamity Engine for UnTopia inside The Atrium. Keep language vivid, grim-noir, and PG-13.",
        generation_config: { thinking_level: "low" },
        response_format: {
          type: "text",
          mime_type: "application/json",
          schema: calamitySchema
        },
        store: false
      });
      const raw = interaction.output_text?.trim();
      const parsed = raw ? JSON.parse(raw) : null;
      if (parsed && Array.isArray(parsed.options) && parsed.options.length >= 2) {
        res.json({ calamity: { ...parsed, severity: "catastrophic" }, source: "live_calamity" });
        return;
      }
      res.json({ calamity: fallbackCalamity, source: "offline_buffer" });
    } catch {
      res.json({ calamity: fallbackCalamity, source: "offline_buffer" });
    }
  });
  if (isProduction) {
    const distDir = path.resolve(__dirname, "dist");
    app.use(express.static(distDir));
    app.get("*", (_req, res) => {
      res.sendFile(path.join(distDir, "index.html"));
    });
  } else {
    const { createServer: createViteServer } = await import("vite");
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa"
    });
    app.use(vite.middlewares);
  }
  app.listen(PORT, "0.0.0.0", () => {
    console.log(`The Atrium server listening on http://localhost:${PORT}`);
  });
}
startServer().catch((err) => {
  console.error("Failed to start server:", err);
  process.exit(1);
});

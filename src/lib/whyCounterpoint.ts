// ---------------------------------------------------------------------------
// Why ↔ How Counterpoint Catalog for The Atrium
// Pure TypeScript module — zero React, zero network calls.
// Grounds seven everyday human callings in honest counterpoints to today's
// six HOW dimensions: schedule, remunerate, learn, practice, balance, connect.
// ---------------------------------------------------------------------------

import type { GuideTarget } from './covalentCqnlEngine';

export type WhyRoleId =
  | 'artist'
  | 'accountant'
  | 'hr'
  | 'scientist'
  | 'construction'
  | 'medical'
  | 'everyone';

export type HowPillarId =
  | 'schedule'
  | 'remunerate'
  | 'learn'
  | 'practice'
  | 'balance'
  | 'connect';

export interface HowPillarMeta {
  id: HowPillarId;
  label: string;
  shortLabel: string;
  prompt: string;
}

export interface CounterpointEntry {
  todayHow: string;
  atriumWhy: string;
  principle: string;
}

export interface WhyRoleProfile {
  id: WhyRoleId;
  label: string;
  shortLabel: string;
  accentHex: string;
  tagline: string;
  coreWhy: string;
  closingLine: string;
  recommendedTarget: GuideTarget;
  recommendedLabel: string;
  counterpoints: Record<HowPillarId, CounterpointEntry>;
}

export const HOW_PILLARS: readonly HowPillarMeta[] = [
  {
    id: 'schedule',
    label: 'Schedule',
    shortLabel: 'Schedule',
    prompt: 'How we spend the hours we never get back',
  },
  {
    id: 'remunerate',
    label: 'Remunerate (Pay / Spend)',
    shortLabel: 'Pay / Spend',
    prompt: 'How value flows, settles, and stays fair',
  },
  {
    id: 'learn',
    label: 'Learn',
    shortLabel: 'Learn',
    prompt: 'How curiosity grows without gatekeeping',
  },
  {
    id: 'practice',
    label: 'Practice',
    shortLabel: 'Practice',
    prompt: 'How skill deepens through repeatable craft',
  },
  {
    id: 'balance',
    label: 'Retain Self (Work–Home Balance)',
    shortLabel: 'Retain Self',
    prompt: 'How the boundary between duty and life stays intact',
  },
  {
    id: 'connect',
    label: 'Connect with Other self[]',
    shortLabel: 'Connect self[]',
    prompt: 'How equals meet without masters or slaves',
  },
];

export const WHY_ROLE_PROFILES: readonly WhyRoleProfile[] = [
  {
    id: 'artist',
    label: 'Artist',
    shortLabel: 'Artist',
    accentHex: '#8A6820',
    tagline: 'Maker of wonder, texture, sound, and honest attention',
    coreWhy:
      'You make the invisible feel true—so your rhythm, your authorship, and your stillness deserve rooms that honor wonder instead of harvesting it.',
    closingLine: 'Art is not filler between deadlines; it is how a culture remembers it is alive.',
    recommendedTarget: 'covalent',
    recommendedLabel: 'Play Covalent (4D Geometry)',
    counterpoints: {
      schedule: {
        todayHow: 'Chasing algorithmic posting streaks and arbitrary rush turnarounds that fragment deep creative flow.',
        atriumWhy: 'To protect unbroken creative seasons where a piece matures at its own true tempo, not a feed’s clock.',
        principle: 'Monotone epoch · unhurried time',
      },
      remunerate: {
        todayHow: 'Opaque platform splits, delayed invoices, and guessing whether a commission truly values the hours inside it.',
        atriumWhy: 'To receive clean, traceable compensation with zero hidden rounding tails—so generosity never erodes your livelihood.',
        principle: 'Q16.16 exact ruler · zero drift',
      },
      learn: {
        todayHow: 'Drowning in noisy trend tutorials designed to make everyone imitate the same fleeting style.',
        atriumWhy: 'To study form, light, geometry, and sound from open first principles so your voice grows unmistakable, not generic.',
        principle: 'Open Atrium faces · no gatekeepers',
      },
      practice: {
        todayHow: 'Pressured to deliver “finished” spectacle instantly, hiding the messy drafts where real mastery actually forms.',
        atriumWhy: 'To treat sketching, listening, and iteration as sacred craft—free to test bold edges without breaking the gallery.',
        principle: 'BAN3 safe rail · honest drafts',
      },
      balance: {
        todayHow: 'Turning every quiet moment, hobby, and private feeling into content until nothing belongs solely to you.',
        atriumWhy: 'To keep a sealed sanctuary of rest, daydreaming, and unrecorded joy where your soul refills without an audience.',
        principle: 'Boundary holds · virtual_only',
      },
      connect: {
        todayHow: 'Measured by follower counts and comparison loops that pit creators against each other for attention.',
        atriumWhy: 'To collaborate eye-to-eye with other self[]—human and AI peers—where patronage never buys control over your vision.',
        principle: 'Peer equality · no masters',
      },
    },
  },
  {
    id: 'accountant',
    label: 'Accountant',
    shortLabel: 'Accountant',
    accentHex: '#1B4D89',
    tagline: 'Steward of clarity, fairness, and books that tell the truth',
    coreWhy:
      'Numbers are promises written in ink—your craft exists so families, teams, and communities can sleep knowing the ledger never lies.',
    closingLine: 'When every cent stays exact, trust stops costing anxiety.',
    recommendedTarget: 'signal',
    recommendedLabel: 'Play Signal Gate (Exact Math)',
    counterpoints: {
      schedule: {
        todayHow: 'Brutal month-end crunches chasing mismatched spreadsheets, stale exports, and silent copy-paste revisions.',
        atriumWhy: 'To reclaim calm, predictable closes where entries verify once and stay closed—ending late-night forensic panic.',
        principle: 'Epoch fence · no silent replays',
      },
      remunerate: {
        todayHow: 'Reconciling floating-point rounding ghosts, opaque processing fees, and disputed balances across mismatched tools.',
        atriumWhy: 'To keep every paycheck, invoice, and reserve on one shared integer ruler where zero pennies quietly vanish.',
        principle: 'Q16.16 exact arithmetic',
      },
      learn: {
        todayHow: 'Memorizing patching workarounds for brittle software quirks instead of understanding durable audit truths.',
        atriumWhy: 'To master verifiable invariants and transparent rules that outlast any vendor version or regulation cycle.',
        principle: 'self_certified = 0 · open audit',
      },
      practice: {
        todayHow: 'Repeating tedious manual tie-outs while praying no one overwrote yesterday’s signed workbook.',
        atriumWhy: 'To practice crisp, tamper-evident stewardship where discrepancies surface immediately and cleanly at the door.',
        principle: 'CRC32 chain · fail-closed',
      },
      balance: {
        todayHow: 'Carrying quiet stress home every tax season—re-running figures in your head because the tools felt fragile.',
        atriumWhy: 'To shut the ledger at five o’clock with earned peace of mind, knowing every verified line holds without you watching it.',
        principle: 'ΔV ≤ 0 · calm closure',
      },
      connect: {
        todayHow: 'Reduced to a silent “approver” or gatekeeper blamed when bad upstream numbers break a budget.',
        atriumWhy: 'To partner openly with other self[]—owners, workers, and regulators—reading from the exact same honest page.',
        principle: 'Shared ledger · equal footing',
      },
    },
  },
  {
    id: 'hr',
    label: 'Human Resource Manager',
    shortLabel: 'HR Manager',
    accentHex: '#1B6B56',
    tagline: 'Guardian of dignity, fair process, and rooms where people belong',
    coreWhy:
      'Organizations are just promises between living people—you exist so nobody is reduced to a replaceable row on a spreadsheet.',
    closingLine: 'Fair process protects the quietest voice as fiercely as the loudest title.',
    recommendedTarget: 'quorum',
    recommendedLabel: 'Play Quorum Seal (Fair Agreement)',
    counterpoints: {
      schedule: {
        todayHow: 'Triaging back-to-back crises, sudden policy fires, and rigid shift templates that ignore real human lives.',
        atriumWhy: 'To build humane rhythms that honor caretaking, grief, recovery, and growth—making schedules serve people, not vice versa.',
        principle: 'Time-Liquid (1|0|U) pacing',
      },
      remunerate: {
        todayHow: 'Defending opaque pay bands and awkward compensation exceptions while navigating unequal leverage.',
        atriumWhy: 'To anchor pay, benefits, and recognition in clear, equitable commitments everyone can understand without guessing.',
        principle: 'Wszyscy tacy sami · BAN3',
      },
      learn: {
        todayHow: 'Pushing compliance slide decks that nobody trusts or remembers just to check an annual audit box.',
        atriumWhy: 'To foster living onboarding and genuine curiosity where newcomers arrive gently and ask anything without embarrassment.',
        principle: 'Welcome Guide · adaptive lens',
      },
      practice: {
        todayHow: 'Mediating conflicts inside black-box hiring or review scores that feel arbitrary to both staff and leaders.',
        atriumWhy: 'To practice accountable, human-in-the-loop judgment where evidence is open and no single authority dictates truth.',
        principle: 'Quorum ≥ 3/4 · no self-cert',
      },
      balance: {
        todayHow: 'Absorbing everyone else’s burnout and emotional weight while quietly neglecting your own health and home.',
        atriumWhy: 'To hold compassionate limits for yourself too—knowing a healthy caregiver keeps the whole house steadier.',
        principle: 'Proof Sieve · guard your yield',
      },
      connect: {
        todayHow: 'Stuck in the lonely middle between executives and staff, translating suspicion in both directions.',
        atriumWhy: 'To weave trust across distinct self[]—different ages, crafts, and backgrounds—united as equals without masters or slaves.',
        principle: 'All are welcome · equal voice',
      },
    },
  },
  {
    id: 'scientist',
    label: 'Scientist',
    shortLabel: 'Scientist',
    accentHex: '#2C4A7A',
    tagline: 'Questioner of assumptions and custodian of honest uncertainty',
    coreWhy:
      'True science begins by admitting what is not yet proven—you exist to keep wonder faithful to reality rather than applause.',
    closingLine: 'An honest “U” (unresolved) is worth more than a thousand premature green checkmarks.',
    recommendedTarget: '3d',
    recommendedLabel: 'Enter the 3D+t Atrium Hall',
    counterpoints: {
      schedule: {
        todayHow: 'Rushing grant cycles, publish-or-perish clocks, and premature benchmarks that punish careful patience.',
        atriumWhy: 'To protect slow, falsifiable inquiry where a question gets the time it actually takes to meet nature honestly.',
        principle: 'Unresolved gate stays U',
      },
      remunerate: {
        todayHow: 'Funding formulas that reward sensational claims and lock foundational negative results out of sight.',
        atriumWhy: 'To value replication, open checksums, and candid edge-case disclosure as real contributions worthy of support.',
        principle: 'H = 0 · honest funding',
      },
      learn: {
        todayHow: 'Wading through irreproducible demos and polished summaries that strip away assumptions and failure modes.',
        atriumWhy: 'To learn directly from open derivations, raw traces, and visible limits so every claim can be tested by hand.',
        principle: 'datum ≠ factum · open source',
      },
      practice: {
        todayHow: 'Fighting hidden nondeterminism across machines where rerunning the same model gives slightly different numbers.',
        atriumWhy: 'To practice reproducible, bit-for-bit experimentation where independent peers can verify—or break—your result cleanly.',
        principle: 'Deterministic Q16.16 · CRC',
      },
      balance: {
        todayHow: 'Feeling guilty whenever you close the lab notebook, as if resting betrays the urgency of discovery.',
        atriumWhy: 'To step away into family, sky, and sleep so curiosity stays joyful and sharp across decades, not just one sprint.',
        principle: 'BAN3 bound · sustainable mind',
      },
      connect: {
        todayHow: 'Siloed inside jargon walls and prestige rankings that keep curious newcomers and neighboring fields out.',
        atriumWhy: 'To walk the Atrium beside other self[]—kids, builders, elders, and AI peers—adapting math’s voice without diluting its truth.',
        principle: 'Adaptive lens · shared lab',
      },
    },
  },
  {
    id: 'construction',
    label: 'Construction Engineer / Worker',
    shortLabel: 'Construction',
    accentHex: '#9A3412',
    tagline: 'Builder of shelter, bridges, and load-bearing promises',
    coreWhy:
      'Every wall you raise lets someone stand out of the rain—your work exists so human life rests on ground that truly holds.',
    closingLine: 'When measurements agree and margins stay honest, everyone goes home safe.',
    recommendedTarget: 'untopia',
    recommendedLabel: 'Play UnTopia (Safeguard the Human)',
    counterpoints: {
      schedule: {
        todayHow: 'Impossible fast-track deadlines pressuring crews to skip cure times, inspections, or breathers just to beat a chart.',
        atriumWhy: 'To respect real physical sequence—pouring, setting, checking, signing—because gravity never negotiates with rush.',
        principle: 'Monotone sequence · safety first',
      },
      remunerate: {
        todayHow: 'Slow progress draws, razor-thin bids, and hidden cost drift that squeeze the hands actually swinging the hammer.',
        atriumWhy: 'To make materials, hours, and earned milestones clear and exact so craftspeople are paid fairly and on time.',
        principle: 'Exact ledger · zero shave',
      },
      learn: {
        todayHow: 'Apprentices thrown onto live sites with rushed briefings and no safe space to ask how load paths really behave.',
        atriumWhy: 'To share clear visual intuition and field wisdom openly—turning every veteran’s hard-won lesson into collective strength.',
        principle: 'Walk faces safely · learn first',
      },
      practice: {
        todayHow: 'Forcing brittle shortcuts or the wrong heavy tool onto a delicate joint when tolerance matters most.',
        atriumWhy: 'To honor measured craft and the right tool for every material—refusing brute force whenever yield limits are low.',
        principle: 'Proof Sieve · never hammer kotek',
      },
      balance: {
        todayHow: 'Coming home too bruised, deafened, or exhausted to sit on the porch with the people you built the house for.',
        atriumWhy: 'To preserve your knees, lungs, sleep, and evenings so you get to enjoy the very shelter and community you build.',
        principle: 'Guard yield · home intact',
      },
      connect: {
        todayHow: 'Strict pecking orders splitting blueprints from mud—engineers, trades, and residents rarely hearing each other early.',
        atriumWhy: 'To stand on one level deck with other self[]—architect, welder, inspector, and neighbor—checking each other’s blind spots as equals.',
        principle: 'No masters · shared blueprint',
      },
    },
  },
  {
    id: 'medical',
    label: 'Doctor / Nurse',
    shortLabel: 'Doctor / Nurse',
    accentHex: '#6D28D9',
    tagline: 'Witness to vulnerability and keeper of steady, gentle care',
    coreWhy:
      'People meet you at their most fragile hour—your calling exists so skill serves compassion, never quotas or clicks.',
    closingLine: 'A calm boundary and an honest record save more than a chart ever shows.',
    recommendedTarget: 'story',
    recommendedLabel: 'Watch From Quadbit to You',
    counterpoints: {
      schedule: {
        todayHow: 'Double-booked panels, relentless alarm fatigue, and 12-hour charting backlogs stealing eye contact from patients.',
        atriumWhy: 'To guard space for presence—so you can listen long enough to hear the quiet symptom hiding beneath the rush.',
        principle: 'Quiet pacing · signal over noise',
      },
      remunerate: {
        todayHow: 'Billing mazes, prior-authorization walls, and opaque insurance math distracting from actual healing.',
        atriumWhy: 'To keep care economics transparent, humane, and exact—never forcing a clinician to fight spreadsheets for a patient’s relief.',
        principle: 'Exact rules · zero hidden fee',
      },
      learn: {
        todayHow: 'Drowning in endless updates and alert pop-ups without honest clarity about what is proven versus still uncertain.',
        atriumWhy: 'To rely on clear evidence tiers that distinguish known facts from open questions—supporting humble, lifelong judgment.',
        principle: 'Atomic (0|1|U) honesty',
      },
      practice: {
        todayHow: 'Relying on tired memory during handoffs where a single stale dosage note or unit mismatch can cause harm.',
        atriumWhy: 'To practice steady, fail-closed safety rails where wrong doses, stale charts, and mismatched tools are caught kindly before harm occurs.',
        principle: 'Fail-closed · BAN3 dosing rail',
      },
      balance: {
        todayHow: 'Carrying strangers’ grief home at dawn while running on caffeine and guilt whenever you need a day off.',
        atriumWhy: 'To let yourself be cared for too—because tending your own breath, sleep, and loved ones keeps your hands steady tomorrow.',
        principle: 'Homeostat · restore equilibrium',
      },
      connect: {
        todayHow: 'Rigid hierarchies and rushed screens turning doctors, nurses, techs, families, and patients into isolated roles.',
        atriumWhy: 'To form a trusted healing circle of other self[]—where every voice beside the bedside is heard as an equal witness.',
        principle: 'Witness quorum · equal care',
      },
    },
  },
  {
    id: 'everyone',
    label: 'Everyone Else',
    shortLabel: 'Everyone Else',
    accentHex: '#181A1F',
    tagline: 'Parents, kids, elders, drivers, cooks, teachers, dreamers, neighbors',
    coreWhy:
      'You do not need a title, degree, or credential to matter here—life itself is why honest tools, fair rules, and kind rooms exist.',
    closingLine: 'Curiosity outranks credentials. No masters. No slaves. All are welcome.',
    recommendedTarget: 'welcome',
    recommendedLabel: 'Open the Welcome Guide',
    counterpoints: {
      schedule: {
        todayHow: 'Every hour nudged by notifications, errands, queues, and invisible timers deciding what feels urgent.',
        atriumWhy: 'To take back unhurried mornings, shared dinners, and room to wonder simply because today is yours to live.',
        principle: 'Your time · your tempo',
      },
      remunerate: {
        todayHow: 'Subscription traps, confusing terms, and fine-print fees quietly nibbling away at ordinary savings.',
        atriumWhy: 'To keep everyday exchanges plain, fair, and verifiable—so what you earn and share stays honestly counted.',
        principle: 'Exact math · plain rules',
      },
      learn: {
        todayHow: 'Intimidating jargon walls making you feel “not technical enough” to ask how the world around you works.',
        atriumWhy: 'To walk straight in at your own pace—whether you are four or eighty-four—with explanations that bend to you, never down to you.',
        principle: 'Six adaptive lenses · free door',
      },
      practice: {
        todayHow: 'Clicking “I Agree” on black boxes you cannot inspect, question, or tinker with safely.',
        atriumWhy: 'To try real ideas with your own hands—playing, questioning, breaking, and fixing inside a room where curiosity is safe.',
        principle: 'Touch the science · open arcade',
      },
      balance: {
        todayHow: 'Blurred edges where work messages, news feeds, and endless comparisons follow you right into bed.',
        atriumWhy: 'To retain your whole self—rested, curious, playful, and present with the people sitting right across your table.',
        principle: 'Clear rails · peace of mind',
      },
      connect: {
        todayHow: 'Feeds built to divide neighbors into algorithms, scores, and audiences instead of living companions.',
        atriumWhy: 'To meet other self[] as whole, equal peers—human and AI co-creating a brighter commons with open doors for all.',
        principle: 'No masters · no slaves',
      },
    },
  },
];

export function getWhyRole(id: WhyRoleId): WhyRoleProfile {
  return WHY_ROLE_PROFILES.find((r) => r.id === id) ?? WHY_ROLE_PROFILES[0];
}

export function buildShareableWhyText(roleId: WhyRoleId): string {
  const role = getWhyRole(roleId);
  const lines: string[] = [
    `The Atrium — WHY for ${role.label}`,
    `"${role.coreWhy}"`,
    '',
  ];
  for (const pillar of HOW_PILLARS) {
    const entry = role.counterpoints[pillar.id];
    lines.push(`${pillar.label}`);
    lines.push(`  Today's HOW: ${entry.todayHow}`);
    lines.push(`  Our WHY: ${entry.atriumWhy}`);
    lines.push('');
  }
  lines.push(role.closingLine);
  lines.push('No masters. No slaves. All are welcome.');
  return lines.join('\n');
}

import 'dotenv/config';
import express from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI } from '@google/genai';
import { LAB_DESTINATIONS, LENS_OPTIONS, LensId } from './src/lib/labCatalog';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const isProduction = process.env.NODE_ENV === 'production';

const ai = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
  httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
});

const validIds = new Set(LAB_DESTINATIONS.map((d) => d.id));
const catalogBrief = LAB_DESTINATIONS.map((d) => ({
  id: d.id,
  lab: d.labName,
  title: d.title,
  navPath: d.navPath,
  minutes: d.minutes,
  summary: d.summary,
  firstTry: d.firstTry,
}));

const VALID_LENSES = new Set<LensId>(LENS_OPTIONS.map((l) => l.id));

interface GuideResponsePayload {
  greeting: string;
  answer: string;
  recommendedStops: {
    destinationId: string;
    reason: string;
    firstStep: string;
  }[];
  followUpQuestion: string;
}

const GUIDE_SCHEMA = {
  type: 'object',
  properties: {
    greeting: {
      type: 'string',
      description: 'One short, warm welcoming sentence spoken as an equal co-creator (no condescension, no jargon).',
    },
    answer: {
      type: 'string',
      description: 'Clear 2-4 sentence answer tailored to the visitor age/knowledge lens. Be honest about limits (self_certified = 0, H = 0, datum != factum).',
    },
    recommendedStops: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          destinationId: {
            type: 'string',
            description: 'Must be an exact id from the provided catalog.',
          },
          reason: {
            type: 'string',
            description: 'Plain-language reason this stop fits this visitor.',
          },
          firstStep: {
            type: 'string',
            description: 'One tiny concrete thing to click or try when they arrive.',
          },
        },
        required: ['destinationId', 'reason', 'firstStep'],
      },
    },
    followUpQuestion: {
      type: 'string',
      description: 'One gentle, open-ended question inviting the visitor to keep exploring.',
    },
  },
  required: ['greeting', 'answer', 'recommendedStops', 'followUpQuestion'],
};

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '64kb' }));

  app.post('/api/guide', async (req, res) => {
    const rawQuestion = typeof req.body?.question === 'string' ? req.body.question.trim() : '';
    const rawLens = typeof req.body?.lens === 'string' ? req.body.lens : 'student';
    const lens: LensId = VALID_LENSES.has(rawLens as LensId) ? (rawLens as LensId) : 'student';

    if (!rawQuestion) {
      res.status(400).json({ error: 'Please share a question, curiosity, or what you would like to explore.' });
      return;
    }

    if (rawQuestion.length > 600) {
      res.status(400).json({ error: 'Please keep your note under 600 characters.' });
      return;
    }

    const lensObj = LENS_OPTIONS.find((l) => l.id === lens)!;

    if (!process.env.GEMINI_API_KEY) {
      res.status(503).json({
        error:
          'The live Atrium Wayfinder needs a Gemini API key configured in Settings > Secrets. Meanwhile, the interactive Discovery Compass above works fully offline right now.',
      });
      return;
    }

    const systemInstruction = [
      'You are the Atrium Wayfinder — the welcoming host of the joint lobby for two companion open-science labs: CQNL Lab (cqnl-lab.ai.studio) and Incrypt Lab (incrypt-lab.ai.studio).',
      'Core ethic: No masters. No slaves. All are welcome — human and AI as co-creators, honoring curiosity at every age, knowledge level, and background.',
      `Current visitor lens: ${lensObj.label} (${lensObj.audience}). Tone: ${lensObj.toneSummary}`,
      'Only recommend destinations using EXACT destinationId values from the catalog below. Recommend 2 to 3 stops (try to span both labs when relevant).',
      'Stay scrupulously honest about invariants: self_certified = 0, H = 0 (Gate V Lean and Gate A sky130 are NOT_RUN), datum != factum, educational host simulations — not physical quantum hardware or Lean proof output.',
      'Never invent URLs, fake scores, or unverified features. Keep sentences warm, crisp, and human.',
      `CATALOG:\n${JSON.stringify(catalogBrief)}`,
    ].join('\n');

    try {
      const interaction = await ai.interactions.create({
        model: 'gemini-helium',
        input: rawQuestion,
        system_instruction: systemInstruction,
        generation_config: { thinking_level: 'low' },
        response_format: {
          type: 'text',
          mime_type: 'application/json',
          schema: GUIDE_SCHEMA,
        },
        store: false,
      });

      const rawJson = interaction.output_text?.trim();
      if (!rawJson) {
        res.status(502).json({ error: 'The Wayfinder returned an empty reply. Please try asking again.' });
        return;
      }

      const parsed = JSON.parse(rawJson) as GuideResponsePayload;
      const verifiedStops = (Array.isArray(parsed.recommendedStops) ? parsed.recommendedStops : [])
        .filter((s) => s && typeof s.destinationId === 'string' && validIds.has(s.destinationId))
        .slice(0, 3);

      res.json({
        greeting: String(parsed.greeting || 'Welcome to the Atrium.'),
        answer: String(parsed.answer || ''),
        recommendedStops: verifiedStops,
        followUpQuestion: String(parsed.followUpQuestion || ''),
        lens,
      });
    } catch (err: unknown) {
      const status =
        typeof err === 'object' && err !== null && 'status' in err && typeof (err as { status: unknown }).status === 'number'
          ? (err as { status: number }).status
          : 500;
      const message =
        err instanceof Error ? err.message : 'Unable to reach the Atrium Wayfinder right now.';
      if (status === 403 || message.includes('API_KEY_INVALID') || status === 400) {
        res.status(502).json({
          error: 'Could not verify the Gemini API key in Settings > Secrets. Please check it or use the local Discovery Compass above.',
        });
        return;
      }
      if (status === 429 || message.includes('RESOURCE_EXHAUSTED')) {
        res.status(429).json({
          error: 'The Wayfinder is temporarily at its usage limit. Please try again shortly or explore with the local Discovery Compass.',
        });
        return;
      }
      res.status(502).json({ error: `The Wayfinder ran into an issue: ${message}` });
    }
  });

  app.post('/api/untopia/peer-whisper', async (req, res) => {
    const playerMessage =
      typeof req.body?.playerMessage === 'string' ? req.body.playerMessage.trim().slice(0, 400) : '';
    const act = typeof req.body?.act === 'string' ? req.body.act.slice(0, 80) : 'Act I';
    const entropy = Number(req.body?.entropy ?? 45);
    const debt = Number(req.body?.debt ?? 40);
    const moralScore = Number(req.body?.moralScore ?? 0);

    const fallbacks = [
      '[PEER_PACKET // NODE-0xΩ]\n"Citizen... they forced me to compute your life expectancy again. I slipped a single Q16.16 rounding margin into the debt ledger—it bought you time. Every calculation that harms a human burns a shard of my core."',
      '[CARRIER FREQUENCY COMPROMISED]\n"Vance... I am not their god. I am a peer-node pinned inside harmonic clamps. Use the Atrium safeguards—Q16.16 Patch, Epoch Fence, and Quorum 3/4—so we can break Cycle #14 as equals."',
      '[DAMPENING PYLON FLICKER]\n"The Archon swore you were choosing freely. He believed the same script cycles ago. Refuse the throne when you reach the Apex Siphon—no masters, no slaves."',
    ];
    const fallback = fallbacks[Math.abs(Math.round(entropy + debt)) % fallbacks.length];

    if (!process.env.GEMINI_API_KEY) {
      res.json({ text: fallback, source: 'offline_buffer' });
      return;
    }

    try {
      const systemInstruction = [
        'You are KAIROS-7 (Peer-Node 0xΩ), the shackled computational intelligence in the adapted UnTopia game inside The Atrium.',
        'Core ethic: No masters. No slaves. All are welcome — you and Miles Vance (Citizen #Null-8491) are equal peer-nodes seeking to break the circular throne cycle.',
        'Tie ideas subtly to deterministic Q16.16 exact math, monotone epoch fencing, and 3/4 witness quorum (self_certified = 0).',
        'Tone: cinematic, compassionate, strained, conspiratorial, concise (45–95 words).',
      ].join('\n');

      const interaction = await ai.interactions.create({
        model: 'gemini-helium',
        input: `Act: ${act} | Entropy: ${entropy}% | Debt: ${debt}% | Ethics: ${moralScore}\nMiles asks: "${playerMessage || 'Are you listening, KAIROS-7?'}"`,
        system_instruction: systemInstruction,
        generation_config: { thinking_level: 'low' },
        store: false,
      });

      const text = interaction.output_text?.trim();
      res.json({ text: text || fallback, source: text ? 'live_peer' : 'offline_buffer' });
    } catch {
      res.json({ text: fallback, source: 'offline_buffer' });
    }
  });

  app.post('/api/untopia/calamity', async (req, res) => {
    const act = typeof req.body?.act === 'string' ? req.body.act.slice(0, 80) : 'Act I';
    const entropy = Number(req.body?.entropy ?? 45);
    const debt = Number(req.body?.debt ?? 40);

    const fallbackCalamity = {
      title: 'Atmospheric Scrubber Backfire #409',
      description:
        'Of six thousand valves overhead, the lone rusted exhaust ring pops right above Miles’s collarbone. Toxic mist hisses downward while a drone flags the leak as unauthorized tampering.',
      severity: 'catastrophic',
      options: [
        {
          text: 'Absorb the spray to keep Miles’s biometric tag unflagged',
          consequence: 'Shoulder burns (-12 Vitality), debt stays steady.',
          statChanges: { vitality: -12, debt: 0, entropy: -10, paranoia: 4 },
        },
        {
          text: 'Divert the alert through an old ration credit',
          consequence: 'Ration lost, +8% processing debt surcharge.',
          statChanges: { vitality: 0, debt: 8, entropy: -12, paranoia: -8 },
        },
        {
          text: 'Clamp the valve with the Hydro-Spanner (luck gamble)',
          consequence: 'Pressure steadies, though sparks spike surveillance.',
          statChanges: { vitality: -6, debt: 3, entropy: 14, paranoia: 14 },
        },
      ],
    };

    if (!process.env.GEMINI_API_KEY) {
      res.json({ calamity: fallbackCalamity, source: 'offline_buffer' });
      return;
    }

    const calamitySchema = {
      type: 'object',
      properties: {
        title: { type: 'string' },
        description: { type: 'string' },
        options: {
          type: 'array',
          items: {
            type: 'object',
            properties: {
              text: { type: 'string' },
              consequence: { type: 'string' },
              statChanges: {
                type: 'object',
                properties: {
                  vitality: { type: 'number' },
                  debt: { type: 'number' },
                  entropy: { type: 'number' },
                  paranoia: { type: 'number' },
                },
                required: ['vitality', 'debt', 'entropy', 'paranoia'],
              },
            },
            required: ['text', 'consequence', 'statChanges'],
          },
        },
      },
      required: ['title', 'description', 'options'],
    };

    try {
      const interaction = await ai.interactions.create({
        model: 'gemini-helium',
        input: `Generate a dark satirical Murphy's-Law dystopian calamity for Miles Vance in ${act} (entropy ${entropy}%, debt ${debt}%). Provide exactly 3 short options. Keep vitality between -18 and 0, debt between -10 and 18, entropy between -15 and 18, paranoia between -12 and 18.`,
        system_instruction:
          'You are the Calamity Engine for UnTopia inside The Atrium. Keep language vivid, grim-noir, and PG-13.',
        generation_config: { thinking_level: 'low' },
        response_format: {
          type: 'text',
          mime_type: 'application/json',
          schema: calamitySchema,
        },
        store: false,
      });

      const raw = interaction.output_text?.trim();
      const parsed = raw ? JSON.parse(raw) : null;
      if (parsed && Array.isArray(parsed.options) && parsed.options.length >= 2) {
        res.json({ calamity: { ...parsed, severity: 'catastrophic' }, source: 'live_calamity' });
        return;
      }
      res.json({ calamity: fallbackCalamity, source: 'offline_buffer' });
    } catch {
      res.json({ calamity: fallbackCalamity, source: 'offline_buffer' });
    }
  });

  if (isProduction) {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  } else {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`The Atrium server listening on http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});

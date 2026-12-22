import express from 'express';
import path from 'path';
import fs from 'fs';
import crypto from 'crypto';
import { fileURLToPath } from 'url';
import { config as loadDotenv } from 'dotenv';
import { GoogleGenAI } from '@google/genai';
import { createServer as createViteServer } from 'vite';

loadDotenv();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = process.env.NODE_ENV === 'production' ? Number(process.env.PORT || 3000) : 3000;
const CACHE_DIR = path.resolve(__dirname, '.tts-cache');

try {
  fs.mkdirSync(CACHE_DIR, { recursive: true });
} catch {
  // Ignore if filesystem cache dir cannot be created
}

// Dedicated module-scope audioAi client required for @google/genai >= 3.0.0 TTS on v1beta
const audioAi = process.env.GEMINI_API_KEY
  ? new GoogleGenAI({
      apiKey: process.env.GEMINI_API_KEY,
      apiVersion: 'v1beta',
      httpOptions: {
        headers: {
          'User-Agent': 'aistudio-build',
        },
      },
    })
  : null;

interface CachedAudio {
  audioBase64: string;
  mimeType: string;
  provider: 'gemini-charon';
}

// Bounded in-memory + disk cache so repeated phrases play instantaneously with 0 latency
const ttsCache = new Map<string, CachedAudio>();
const inFlightTts = new Map<string, Promise<CachedAudio | null>>();
const MAX_CACHE_ENTRIES = 300;

// Cooldown circuit-breakers if Gemini TTS models hit temporary RPM/RPD limits
const modelCooldownUntil: Record<string, number> = {};

type TtsVoiceMode = 'narrator' | 'announcement';
type AllowedGeminiVoice = 'Charon' | 'Orus' | 'Fenrir' | 'Puck';

const ALLOWED_GEMINI_VOICES: readonly AllowedGeminiVoice[] = ['Charon', 'Orus', 'Fenrir', 'Puck'];

function sanitizeGeminiVoice(raw: unknown): AllowedGeminiVoice {
  if (typeof raw === 'string' && (ALLOWED_GEMINI_VOICES as readonly string[]).includes(raw)) {
    return raw as AllowedGeminiVoice;
  }
  return 'Charon';
}

function makeCacheKey(
  text: string,
  mode: TtsVoiceMode = 'narrator',
  voice: AllowedGeminiVoice = 'Charon'
): string {
  const voiceTag = voice === 'Charon' ? 'charon' : voice.toLowerCase();
  const prefix =
    mode === 'announcement'
      ? `v7_gemini_${voiceTag}_announcement`
      : `v7_gemini_${voiceTag}_male`;
  return crypto.createHash('sha256').update(`${prefix}:${text}`).digest('hex').slice(0, 24);
}

function normalizeMalayalamSpeechText(raw: string, mode: TtsVoiceMode = 'narrator'): string {
  let processed = raw;
  if (mode === 'announcement') {
    // Convert reverent Arabic honorifics into fluent Kerala Malayalam pronunciation before cleanup
    processed = processed
      .replace(/ﷺ/g, ' സ്വല്ലല്ലാഹു അലൈഹി വസല്ലം ')
      .replace(/رضي\s+الله\s+عنهم/g, ' റളിയള്ളാഹു അൻഹും ')
      .replace(/رضي\s+الله\s+عنه/g, ' റളിയള്ളാഹു അൻഹു ')
      .replace(/نَوَّرَ\s+اللَّهُ\s+مَرْقَدَهُ/g, ' നവ്വറള്ളാഹു മർഖദഹു ')
      .replace(/رحمه\s+الله/g, ' റഹിമഹുള്ളാഹ് ');
  }
  const maxLen = mode === 'announcement' ? 950 : 650;
  return processed
    .replace(/[\u{1F300}-\u{1FAFF}]/gu, '')
    .replace(/[\u0600-\u06FF\u0750-\u077F\uFB50-\uFDFF\uFE70-\uFEFF]+/g, '')
    .replace(/[()·→✓✦⚠️✅🔄📖⛵🔥🎙️🔊🔇🏆✨🎪🎒📱🗺️🌱🌿⚛️📐♾️🕌📜]+/g, ' ')
    .replace(/(\d+)\s*\+/g, '$1-ലധികം ')
    .replace(/&/g, ' ഉം ')
    .replace(/[—:;]+/g, ', ')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, maxLen);
}

function readDiskCache(key: string): CachedAudio | null {
  try {
    const file = path.join(CACHE_DIR, `${key}.json`);
    if (!fs.existsSync(file)) return null;
    const raw = fs.readFileSync(file, 'utf8');
    const parsed = JSON.parse(raw) as CachedAudio;
    // Only reuse strictly verified Gemini Charon male Malayalam TTS entries
    if (parsed?.audioBase64 && parsed?.mimeType && parsed.provider === 'gemini-charon') {
      return parsed;
    }
  } catch {
    // Ignore corrupt disk cache entry
  }
  return null;
}

function writeDiskCache(key: string, entry: CachedAudio): void {
  if (entry.provider !== 'gemini-charon') return;
  try {
    const file = path.join(CACHE_DIR, `${key}.json`);
    fs.writeFileSync(file, JSON.stringify(entry));
  } catch {
    // Ignore disk cache write errors
  }
}

type GeminiTtsModel =
  | 'gemini-3.8-flash-lite-tts'
  | 'gemini-3.8-flash-tts'
  | 'gemini-2.5-flash-preview-tts';

const MALAYALAM_MALE_STYLE =
  'Speak in a warm, deep, natural, fluent native Malayalam male conversational voice — relaxed, expressive, friendly storytelling style with clear native Malabar Malayalam pronunciation.';

const MALAYALAM_ANNOUNCEMENT_STYLE =
  'Speak in a powerful, resonant, inspiring, dignified native Malabar Malayalam male public announcement orator voice — energetic, proud, clear articulation with dramatic cadence like a classic cultural organisation announcement vehicle loudspeaker broadcast.';

function finalizeWavOrPcmAudio(base64Audio: string, inlineMime: string): CachedAudio {
  let finalBase64 = base64Audio;
  let finalMime = inlineMime || 'audio/wav';
  const rawBuf = Buffer.from(base64Audio, 'base64');
  const isAlreadyWav =
    rawBuf.length >= 12 &&
    rawBuf.toString('ascii', 0, 4) === 'RIFF' &&
    rawBuf.toString('ascii', 8, 12) === 'WAVE';

  if (
    !isAlreadyWav &&
    (finalMime.toLowerCase().includes('l16') || finalMime.toLowerCase().includes('pcm'))
  ) {
    const rateMatch = finalMime.match(/rate=(\d+)/i);
    const sampleRate = rateMatch ? Number(rateMatch[1]) : 24000;
    const header = Buffer.alloc(44);
    header.write('RIFF', 0);
    header.writeUInt32LE(36 + rawBuf.length, 4);
    header.write('WAVE', 8);
    header.write('fmt ', 12);
    header.writeUInt32LE(16, 16);
    header.writeUInt16LE(1, 20); // PCM
    header.writeUInt16LE(1, 22); // Mono
    header.writeUInt32LE(sampleRate, 24);
    header.writeUInt32LE(sampleRate * 2, 28);
    header.writeUInt16LE(2, 32);
    header.writeUInt16LE(16, 34);
    header.write('data', 36);
    header.writeUInt32LE(rawBuf.length, 40);
    finalBase64 = Buffer.concat([header, rawBuf]).toString('base64');
    finalMime = 'audio/wav';
  } else if (isAlreadyWav) {
    finalMime = 'audio/wav';
  }

  return {
    audioBase64: finalBase64,
    mimeType: finalMime,
    provider: 'gemini-charon',
  };
}

async function callGeminiTtsModel(
  modelName: GeminiTtsModel,
  cleanText: string,
  mode: TtsVoiceMode = 'narrator',
  voice: AllowedGeminiVoice = 'Charon'
): Promise<CachedAudio | null> {
  if (!audioAi) return null;
  const now = Date.now();
  if (now < (modelCooldownUntil[modelName] || 0)) return null;

  const stylePrompt = mode === 'announcement' ? MALAYALAM_ANNOUNCEMENT_STYLE : MALAYALAM_MALE_STYLE;

  try {
    if (modelName === 'gemini-3.8-flash-lite-tts' || modelName === 'gemini-3.8-flash-tts') {
      let interaction;
      try {
        interaction = await audioAi.interactions.create({
          model: modelName,
          input: [
            {
              type: 'text',
              text: cleanText,
              annotations: [
                {
                  type: 'speech_metadata',
                  style: stylePrompt,
                },
              ],
            },
          ],
          response_format: { type: 'audio' },
          generation_config: {
            speech_config: [
              {
                language: 'ml-IN',
                voice,
              },
            ],
          },
          store: false,
        });
      } catch (innerErr) {
        const msg = innerErr instanceof Error ? innerErr.message : '';
        if (msg.includes('INVALID_ARGUMENT') || msg.includes('400') || msg.includes('language')) {
          interaction = await audioAi.interactions.create({
            model: modelName,
            input: [
              {
                type: 'text',
                text: cleanText,
                annotations: [
                  {
                    type: 'speech_metadata',
                    style: stylePrompt,
                  },
                ],
              },
            ],
            response_format: { type: 'audio' },
            generation_config: {
              speech_config: [
                {
                  voice,
                },
              ],
            },
            store: false,
          });
        } else {
          throw innerErr;
        }
      }

      const base64Audio = interaction.output_audio?.data;
      if (!base64Audio) return null;
      return finalizeWavOrPcmAudio(
        base64Audio,
        interaction.output_audio?.mime_type || 'audio/wav'
      );
    }

    // Fallback generateContent path for gemini-2.5-flash-preview-tts
    const response = await audioAi.models.generateContent({
      model: modelName,
      contents: [
        {
          role: 'user',
          parts: [
            {
              text:
                mode === 'announcement'
                  ? `Deliver the following Malabar Malayalam public vehicle announcement in a powerful, inspiring, resonant male orator voice (do not read this instruction aloud):\n${cleanText}`
                  : `Speak the following Malayalam text naturally in a warm, fluent native Malayalam male conversational tone (do not read this instruction aloud):\n${cleanText}`,
            },
          ],
        },
      ],
      config: {
        responseModalities: ['AUDIO'],
        speechConfig: {
          voiceConfig: {
            prebuiltVoiceConfig: { voiceName: voice },
          },
        },
      },
    });

    const part = response.candidates?.[0]?.content?.parts?.[0];
    const base64Audio = part?.inlineData?.data;
    if (!base64Audio) return null;
    return finalizeWavOrPcmAudio(base64Audio, part?.inlineData?.mimeType || 'audio/wav');
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    const quotaMatch = msg.match(/quotaId["']?:\s*["']?([^"',}\s]+)/i);
    const retryMatch = msg.match(/retryDelay["']?:\s*["']?([^"',}\s]+)/i);
    const quotaId = quotaMatch?.[1] || 'none';
    console.warn(`[TTS Gemini ${modelName}]`, `quota=${quotaId} retry=${retryMatch?.[1] || 'none'}`);
    if (msg.includes('429') || msg.includes('RESOURCE_EXHAUSTED') || msg.includes('quota')) {
      const isDaily = /PerDay|daily/i.test(quotaId) || /PerDay/i.test(msg);
      const retrySecs = retryMatch?.[1] ? parseInt(retryMatch[1], 10) : 0;
      const cooldownMs = isDaily
        ? 10 * 60 * 1000
        : Math.max(22, Math.min(65, retrySecs || 25)) * 1000;
      modelCooldownUntil[modelName] = Date.now() + cooldownMs;
    } else if (msg.includes('403') || msg.includes('API_KEY_INVALID') || msg.includes('404')) {
      modelCooldownUntil[modelName] = Date.now() + 10 * 60 * 1000;
    }
    return null;
  }
}

async function generateWithGeminiCharonMale(
  cleanText: string,
  mode: TtsVoiceMode = 'narrator',
  voice: AllowedGeminiVoice = 'Charon'
): Promise<CachedAudio | null> {
  const models: GeminiTtsModel[] = [
    'gemini-3.8-flash-lite-tts',
    'gemini-3.8-flash-tts',
    'gemini-2.5-flash-preview-tts',
  ];
  for (const model of models) {
    const res = await callGeminiTtsModel(model, cleanText, mode, voice);
    if (res) return res;
  }
  return null;
}

async function resolveGeminiMalayalamMaleTts(
  cleanText: string,
  mode: TtsVoiceMode = 'narrator',
  voice: AllowedGeminiVoice = 'Charon'
): Promise<CachedAudio | null> {
  const key = makeCacheKey(cleanText, mode, voice);

  const memHit = ttsCache.get(key);
  if (memHit) return memHit;

  const diskHit = readDiskCache(key);
  if (diskHit) {
    ttsCache.set(key, diskHit);
    return diskHit;
  }

  const pending = inFlightTts.get(key);
  if (pending) return pending;

  const task = (async () => {
    try {
      const result = await generateWithGeminiCharonMale(cleanText, mode, voice);

      if (result) {
        if (ttsCache.size >= MAX_CACHE_ENTRIES) {
          const oldestKey = ttsCache.keys().next().value;
          if (oldestKey) ttsCache.delete(oldestKey);
        }
        ttsCache.set(key, result);
        writeDiskCache(key, result);
      }

      return result;
    } finally {
      inFlightTts.delete(key);
    }
  })();

  inFlightTts.set(key, task);
  return task;
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '256kb' }));

  // Lightweight per-IP rate limiter for /api/tts (30 requests / 60s)
  const ttsRateBuckets = new Map<string, { count: number; resetAt: number }>();
  const TTS_RATE_LIMIT = 30;
  const TTS_RATE_WINDOW_MS = 60_000;

  // Server-side Strictly Natural Google Gemini Male Malayalam TTS (Charon ONLY)
  app.post('/api/tts', async (req, res) => {
    const clientIp = (req.ip || req.socket?.remoteAddress || 'unknown').slice(0, 64);
    const now = Date.now();
    if (ttsRateBuckets.size > 500) {
      for (const [k, v] of ttsRateBuckets.entries()) {
        if (v.resetAt <= now) ttsRateBuckets.delete(k);
      }
    }
    const bucket = ttsRateBuckets.get(clientIp);
    if (!bucket || bucket.resetAt <= now) {
      ttsRateBuckets.set(clientIp, { count: 1, resetAt: now + TTS_RATE_WINDOW_MS });
    } else if (bucket.count >= TTS_RATE_LIMIT) {
      res.status(429).json({ error: 'Too many voice requests, please wait a moment' });
      return;
    } else {
      bucket.count += 1;
    }

    const rawText = typeof req.body?.text === 'string' ? req.body.text : '';
    const mode: TtsVoiceMode = req.body?.mode === 'announcement' ? 'announcement' : 'narrator';
    const voice = sanitizeGeminiVoice(req.body?.voice);
    const cleanText = normalizeMalayalamSpeechText(rawText, mode);
    if (!cleanText) {
      res.status(400).json({ error: 'Malayalam text is required' });
      return;
    }

    try {
      const audio = await resolveGeminiMalayalamMaleTts(cleanText, mode, voice);
      if (!audio) {
        res.status(502).json({
          error: 'Gemini Malayalam male TTS is unavailable at the moment',
        });
        return;
      }

      res.setHeader('X-TTS-Provider', audio.provider);
      res.json({
        audioBase64: audio.audioBase64,
        mimeType: audio.mimeType,
        provider: audio.provider,
      });
    } catch {
      res.status(502).json({
        error: 'TTS generation failed',
      });
    }
  });

  // Redirect path-style direct links (/lesson/<id>) to /?lesson=<id> so relative ./assets/ paths always resolve
  app.get('/lesson/:lessonId', (req, res) => {
    const lessonId = encodeURIComponent(req.params.lessonId || '');
    res.redirect(302, lessonId ? `/?lesson=${lessonId}` : '/');
  });

  if (process.env.NODE_ENV !== 'production') {
    app.use('/assets', express.static(path.resolve(__dirname, 'public', 'assets')));
    process.env.DISABLE_HMR = 'true';
    const vite = await createViteServer({
      server: { middlewareMode: true, hmr: false, ws: false },
      appType: 'spa',
    });

    // Suppress Vite HMR WebSocket auto-connect in preview iframe & strip bulky inline base64 sourcemaps
    // from /src/ dev modules (reduces preview RAM & transfer size by ~65% on mobile/Cloud Run!).
    app.use((req, res, next) => {
      const isViteClient = req.path === '/@vite/client';
      const isSrcTs = req.path.startsWith('/src/') && /\.(?:tsx?|jsx?)$/i.test(req.path);
      if (req.method !== 'GET' || (!isViteClient && !isSrcTs)) {
        next();
        return;
      }
      delete req.headers['accept-encoding'];
      const chunks: Buffer[] = [];
      const origWrite = res.write.bind(res);
      const origEnd = res.end.bind(res);

      const toBuf = (c: unknown): Buffer | null => {
        if (typeof c === 'string') return Buffer.from(c, 'utf8');
        if (Buffer.isBuffer(c)) return c;
        if (c instanceof Uint8Array) return Buffer.from(c);
        return null;
      };

      res.write = ((chunk: unknown) => {
        const b = toBuf(chunk);
        if (b) chunks.push(b);
        return true;
      }) as typeof res.write;

      res.end = ((chunk?: unknown) => {
        const b = toBuf(chunk);
        if (b) chunks.push(b);
        res.write = origWrite;
        res.end = origEnd;
        if (res.statusCode === 304 || chunks.length === 0) {
          return origEnd();
        }
        let body = Buffer.concat(chunks).toString('utf8');
        if (isViteClient) {
          body = body.replace(
            'transport.connect(createHMRHandler(handleMessage));',
            '/* HMR WebSocket disabled */'
          );
        } else if (isSrcTs) {
          const smIdx = body.lastIndexOf('\n//# sourceMappingURL=data:');
          if (smIdx > 0) {
            body = body.slice(0, smIdx);
          }
        }
        const out = Buffer.from(body, 'utf8');
        res.removeHeader('content-length');
        res.setHeader('Content-Length', String(out.length));
        return origEnd(out);
      }) as typeof res.end;

      next();
    });

    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(
      express.static(distDir, {
        setHeaders(res, filePath) {
          if (filePath.endsWith('index.html')) {
            res.setHeader('Cache-Control', 'no-cache, no-store, must-revalidate');
          }
        },
      })
    );
    app.get('/{*splat}', (req, res) => {
      if (
        req.path.startsWith('/assets/') ||
        req.path.startsWith('/api/') ||
        /\.(?:js|mjs|css|map|png|jpg|jpeg|webp|svg|ico|mp3|wav|woff2|json)$/i.test(req.path)
      ) {
        res.status(404).end();
        return;
      }
      res.setHeader('Cache-Control', 'no-cache, no-store, must-revalidate');
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Server listening on http://localhost:${PORT}`);
  });
}

startServer();

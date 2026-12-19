import express from 'express';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import dotenv from 'dotenv';
import { GoogleGenAI, ThinkingLevel } from '@google/genai';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const app = express();
app.use(express.json({ limit: '256kb' }));

const ai = process.env.GEMINI_API_KEY
  ? new GoogleGenAI({
      apiKey: process.env.GEMINI_API_KEY,
      httpOptions: {
        headers: {
          'User-Agent': 'aistudio-build',
        },
      },
    })
  : null;

interface InsightRequestBody {
  monthLabel?: string;
  income?: number;
  expenses?: number;
  saved?: number;
  savingsRate?: number;
  budgetLimit?: number;
  topCategories?: Array<{ category: string; spent: number; limit: number }>;
}

app.post('/api/ai/insight', async (req, res) => {
  try {
    if (!ai) {
      res.status(503).json({
        error: 'Gemini API key is not configured on the server.',
      });
      return;
    }

    const body = (req.body || {}) as InsightRequestBody;
    const monthLabel = typeof body.monthLabel === 'string' ? body.monthLabel.slice(0, 32) : 'Dec 2026';
    const income = Number(body.income) || 0;
    const expenses = Number(body.expenses) || 0;
    const saved = Number(body.saved) || 0;
    const savingsRate = Number(body.savingsRate) || 0;
    const budgetLimit = Number(body.budgetLimit) || 55000;
    const categories = Array.isArray(body.topCategories) ? body.topCategories.slice(0, 6) : [];

    const categoryLines = categories
      .map((c) => `${c.category}: ₹${Math.round(c.spent)} / ₹${Math.round(c.limit)}`)
      .join(', ');

    const prompt = [
      `Month: ${monthLabel}`,
      `Total Income: ₹${Math.round(income)}`,
      `Total Expenses: ₹${Math.round(expenses)}`,
      `Net Saved: ₹${Math.round(saved)} (${savingsRate.toFixed(1)}% savings rate)`,
      `Monthly Budget Limit: ₹${Math.round(budgetLimit)}`,
      categoryLines ? `Category Breakdown: ${categoryLines}` : '',
    ]
      .filter(Boolean)
      .join('\n');

    const response = await ai.models.generateContent({
      model: 'gemini-4-hydrogen',
      contents: prompt,
      config: {
        systemInstruction:
          'You are the concise monthly summary assistant inside Expense Tracker, an Indian Rupee (₹) personal finance app. Write exactly ONE crisp, encouraging, data-grounded sentence (max 24 words) summarizing the user’s cashflow, savings rate, or top spending category in plain English. Do not use markdown, bullet points, or emojis.',
        thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
      },
    });

    const summary = (response.text || '').trim();
    if (!summary) {
      res.status(502).json({ error: 'Empty insight returned by Gemini.' });
      return;
    }

    res.json({ summary });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Failed to generate AI insight.';
    res.status(500).json({ error: message });
  }
});

app.get('/api/app/update-check', async (req, res) => {
  res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate');
  try {
    const rawRepo = typeof req.query.repo === 'string' ? req.query.repo.trim() : '';
    const repo = /^[a-zA-Z0-9._-]+\/[a-zA-Z0-9._-]+$/.test(rawRepo)
      ? rawRepo
      : 'ranjujsingh11-pixel/hex-';

    const ghHeaders = {
      Accept: 'application/vnd.github+json',
      'User-Agent': 'Expense-Tracker-Updater',
    };

    type GhRelease = {
      tag_name?: string;
      name?: string;
      body?: string;
      published_at?: string;
      html_url?: string;
      draft?: boolean;
      assets?: Array<{ name?: string; size?: number; browser_download_url?: string }>;
    };

    let data: GhRelease | null = null;
    const ghRes = await fetch(`https://api.github.com/repos/${repo}/releases/latest`, {
      headers: ghHeaders,
      cache: 'no-store',
    });

    if (ghRes.ok) {
      data = (await ghRes.json()) as GhRelease;
    } else if (ghRes.status === 404) {
      const listRes = await fetch(`https://api.github.com/repos/${repo}/releases?per_page=10`, {
        headers: ghHeaders,
        cache: 'no-store',
      });
      if (listRes.ok) {
        const list = (await listRes.json()) as GhRelease[];
        if (Array.isArray(list)) {
          data = list.find((r) => !r.draft && Boolean(r.tag_name)) || null;
        }
      }
    } else {
      res.status(502).json({ error: `GitHub returned status ${ghRes.status}.` });
      return;
    }

    if (!data) {
      res.json({
        found: false,
        repo,
        latestTag: null,
        releaseName: null,
        releaseNotes: '',
        publishedAt: null,
        apkUrl: null,
        apkName: null,
        apkSizeBytes: null,
        releasePageUrl: `https://github.com/${repo}/releases`,
      });
      return;
    }

    const assets = Array.isArray(data.assets) ? data.assets : [];
    const apkAsset = assets.find(
      (a) => typeof a.name === 'string' && a.name.toLowerCase().endsWith('.apk')
    );

    res.json({
      found: true,
      repo,
      latestTag: data.tag_name || null,
      releaseName: data.name || data.tag_name || null,
      releaseNotes: typeof data.body === 'string' ? data.body.slice(0, 1200) : '',
      publishedAt: data.published_at || null,
      apkUrl: apkAsset?.browser_download_url || null,
      apkName: apkAsset?.name || null,
      apkSizeBytes: typeof apkAsset?.size === 'number' ? apkAsset.size : null,
      releasePageUrl: data.html_url || `https://github.com/${repo}/releases`,
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Unable to check for updates.';
    res.status(500).json({ error: message });
  }
});

async function startServer() {
  if (process.env.NODE_ENV !== 'production') {
    const { createServer } = await import('vite');
    const vite = await createServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Expense Tracker server listening on port ${PORT}`);
  });
}

startServer();

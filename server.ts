import express from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import dotenv from 'dotenv';
import { GoogleGenAI, Type } from '@google/genai';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT || 3000);

function getAiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
    throw new Error('GEMINI_API_KEY is not configured. Please add your Gemini API key in Settings > Secrets.');
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

function extractCleanJson(raw: string): Record<string, unknown> {
  const cleaned = raw
    .replace(/^```(?:json)?\s*/i, '')
    .replace(/\s*```$/i, '')
    .trim();

  try {
    const direct = JSON.parse(cleaned);
    if (direct && typeof direct === 'object' && !Array.isArray(direct)) {
      return direct as Record<string, unknown>;
    }
  } catch {
    // Fall through to bracket extraction
  }

  const firstBrace = cleaned.indexOf('{');
  const lastBrace = cleaned.lastIndexOf('}');
  if (firstBrace !== -1 && lastBrace > firstBrace) {
    const sliced = cleaned.slice(firstBrace, lastBrace + 1);
    const parsed = JSON.parse(sliced);
    if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
      return parsed as Record<string, unknown>;
    }
  }

  throw new Error('Invalid JSON structure');
}

async function generateStrictJsonWithRetry<T extends Record<string, unknown>>(
  ai: GoogleGenAI,
  request: {
    contents: string;
    systemInstruction: string;
    responseSchema: Record<string, unknown>;
  },
  validate: (obj: Record<string, unknown>) => boolean,
  maxRetries = 2
): Promise<T> {
  let lastErr: unknown;
  for (let attempt = 0; attempt <= maxRetries; attempt++) {
    try {
      const strictInstruction = `${request.systemInstruction} CRITICAL: Return ONLY valid JSON matching the schema. No markdown fences, no prose, no extra text.`;
      const response = await ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: request.contents,
        config: {
          systemInstruction: strictInstruction,
          responseMimeType: 'application/json',
          responseSchema: request.responseSchema,
        },
      });

      const parsed = extractCleanJson(response.text ?? '');
      if (!validate(parsed)) {
        throw new Error('Incomplete JSON fields');
      }
      return parsed as T;
    } catch (err) {
      lastErr = err;
    }
  }
  throw lastErr instanceof Error ? lastErr : new Error('Unable to summarize, try again');
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '1mb' }));

  app.get('/api/health', (_req, res) => {
    res.json({ ok: true, service: 'neovox-business' });
  });

  // 1. AI Payment Reminder (Email)
  app.post('/api/ai/payment-reminder', async (req, res) => {
    try {
      const { customerName, amountFormatted, businessName, country, lastOrderSummary } = req.body ?? {};
      if (!customerName || !amountFormatted || !businessName) {
        res.status(400).json({ error: 'Customer name, amount, and business name are required.' });
        return;
      }

      const ai = getAiClient();
      const prompt = [
        `Write a polite, clear, professional payment reminder in international English for a customer who owes money.`,
        `Business Name: ${String(businessName).slice(0, 120)}`,
        `Region: ${String(country || 'Worldwide').slice(0, 60)}`,
        `Customer Name: ${String(customerName).slice(0, 100)}`,
        `Amount Owing: ${String(amountFormatted).slice(0, 40)}`,
        `Recent Order/Service: ${String(lastOrderSummary || 'Recent purchase').slice(0, 180)}`,
        `Keep the tone warm, respectful, and concise. Include clear next steps to settle the balance.`,
      ].join('\n');

      const parsed = await generateStrictJsonWithRetry(
        ai,
        {
          contents: prompt,
          systemInstruction:
            'You are a polite customer relations specialist writing clear international English payment reminders.',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              emailSubject: { type: Type.STRING, description: 'Short polite email subject line.' },
              emailBody: { type: Type.STRING, description: 'Polite email body in plain international English.' },
            },
            required: ['emailSubject', 'emailBody'],
          },
        },
        (obj) => typeof obj.emailSubject === 'string' && typeof obj.emailBody === 'string'
      );

      res.json(parsed);
    } catch (err) {
      const msg = err instanceof Error && err.message.includes('GEMINI_API_KEY')
        ? err.message
        : 'Unable to draft payment reminder right now, please try again.';
      res.status(500).json({ error: msg });
    }
  });

  // 1b. AI Summarize Sales of Today (Strict JSON + 2 Automatic Retries)
  app.post('/api/ai/summarize-today-sales', async (req, res) => {
    try {
      const { businessName, currencyCode, todayTotalFormatted, transactionsCount, paymentBreakdown, salesList } =
        req.body ?? {};
      if (!businessName) {
        res.status(400).json({ error: 'Business name is required.' });
        return;
      }

      const ai = getAiClient();
      const prompt = [
        `Summarize today's sales for ${String(businessName).slice(0, 120)} (${String(currencyCode || 'USD')}).`,
        `Today's Total Sales: ${String(todayTotalFormatted || '0')}`,
        `Total Transactions Today: ${Number(transactionsCount ?? 0)}`,
        `Payment Method Breakdown: ${String(paymentBreakdown || 'No breakdown').slice(0, 400)}`,
        `Recent Transactions: ${JSON.stringify(Array.isArray(salesList) ? salesList.slice(0, 20) : []).slice(0, 1800)}`,
        `Provide concise plain-English fields: headline, totalSummary, topProduct, paymentSplit, keyTakeaway.`,
      ].join('\n');

      const parsed = await generateStrictJsonWithRetry(
        ai,
        {
          contents: prompt,
          systemInstruction: 'You summarize daily business sales cleanly in plain international English.',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              headline: { type: Type.STRING, description: '1-sentence summary of today sales performance.' },
              totalSummary: { type: Type.STRING, description: 'Summary of total sales and transaction volume.' },
              topProduct: { type: Type.STRING, description: 'Top selling product or service today.' },
              paymentSplit: { type: Type.STRING, description: 'Summary of Cash, Card, Transfer, PayPal, Stripe split.' },
              keyTakeaway: { type: Type.STRING, description: '1 practical takeaway for the owner today.' },
            },
            required: ['headline', 'totalSummary', 'topProduct', 'paymentSplit', 'keyTakeaway'],
          },
        },
        (obj) =>
          typeof obj.headline === 'string' &&
          typeof obj.totalSummary === 'string' &&
          typeof obj.topProduct === 'string' &&
          typeof obj.paymentSplit === 'string' &&
          typeof obj.keyTakeaway === 'string',
        2
      );

      res.json(parsed);
    } catch {
      res.status(500).json({ error: 'Unable to summarize, try again' });
    }
  });

  // 2. AI Business Advisor (3 actions for tomorrow in simple English)
  app.post('/api/ai/business-advisor', async (req, res) => {
    try {
      const {
        businessName,
        salesThisWeekFormatted,
        salesLastWeekFormatted,
        salesChangePct,
        unreturnedCustomersCount,
        recoverableAmountFormatted,
        owingSummary,
        lowStockSummary,
        staffSummary,
      } = req.body ?? {};

      if (!businessName) {
        res.status(400).json({ error: 'Business details are required.' });
        return;
      }

      const ai = getAiClient();
      const prompt = [
        `Analyze this business snapshot and write 1 clear headline insight plus exactly 3 practical actions for tomorrow in simple international English.`,
        `Business: ${String(businessName).slice(0, 120)}`,
        `Sales This Week: ${String(salesThisWeekFormatted || 'N/A')}`,
        `Sales Last Week: ${String(salesLastWeekFormatted || 'N/A')}`,
        `Week-over-Week Change: ${String(salesChangePct ?? 0)}%`,
        `Inactive/Unreturned Customers: ${Number(unreturnedCustomersCount ?? 0)} (potential recovery ${String(recoverableAmountFormatted || '0')})`,
        `Customers Owing: ${String(owingSummary || 'None').slice(0, 400)}`,
        `Low Stock Alerts: ${String(lowStockSummary || 'All stock healthy').slice(0, 400)}`,
        `Staff Today: ${String(staffSummary || 'All present').slice(0, 300)}`,
        `Make every action concrete, numbered, and directly tied to the numbers above.`,
      ].join('\n');

      const parsed = await generateStrictJsonWithRetry(
        ai,
        {
          contents: prompt,
          systemInstruction:
            'You are an experienced business operations advisor speaking in simple, practical international English.',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              headlineInsight: {
                type: Type.STRING,
                description: 'One direct 1-2 sentence summary mentioning key numbers like sales change or recoverable revenue.',
              },
              actions: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    title: { type: Type.STRING, description: 'Short action headline (max 8 words).' },
                    detail: { type: Type.STRING, description: 'Clear instruction for tomorrow in simple English.' },
                    expectedImpact: { type: Type.STRING, description: 'Expected business result (e.g. Recover $1,200).' },
                  },
                  required: ['title', 'detail', 'expectedImpact'],
                },
              },
            },
            required: ['headlineInsight', 'actions'],
          },
        },
        (obj) => typeof obj.headlineInsight === 'string' && Array.isArray(obj.actions),
        2
      );

      res.json(parsed);
    } catch {
      res.status(500).json({ error: 'Unable to summarize, try again' });
    }
  });

  // 3. CEO Multi-Branch AI Insight
  app.post('/api/ai/ceo-branch-insight', async (req, res) => {
    try {
      const { companyName, currencyCode, branches } = req.body ?? {};
      if (!companyName || !Array.isArray(branches)) {
        res.status(400).json({ error: 'Company name and branches array are required.' });
        return;
      }

      const ai = getAiClient();
      const branchSummary = branches
        .slice(0, 25)
        .map((b: Record<string, unknown>) =>
          `${b.name} (${b.city}, Manager: ${b.managerName}): This month ${b.monthlySalesFormatted}, Last month ${b.prevMonthSalesFormatted}, Today ${b.todaySalesFormatted}, Staff working ${b.staffWorkingCount}, Owing ${b.owingFormatted}`
        )
        .join('\n');

      const prompt = [
        `Review branch performance for ${String(companyName).slice(0, 120)} (currency: ${String(currencyCode || 'USD')}):`,
        branchSummary,
        `Identify any branch that dropped significantly and name its manager who needs support, highlight the strongest growing branch, and provide 3 concise executive recommendations in plain international English.`,
      ].join('\n\n');

      const parsed = await generateStrictJsonWithRetry(
        ai,
        {
          contents: prompt,
          systemInstruction: 'You are an executive operations analyst briefing a multi-branch CEO in clear international English.',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              headlineAlert: {
                type: Type.STRING,
                description: 'Direct 1-2 sentence executive alert (e.g. which branch dropped and which manager needs support).',
              },
              topPerformingBranch: { type: Type.STRING, description: 'Best performing branch summary.' },
              recommendations: {
                type: Type.ARRAY,
                items: { type: Type.STRING },
              },
            },
            required: ['headlineAlert', 'topPerformingBranch', 'recommendations'],
          },
        },
        (obj) => typeof obj.headlineAlert === 'string' && Array.isArray(obj.recommendations),
        2
      );

      res.json(parsed);
    } catch {
      res.status(500).json({ error: 'Unable to summarize, try again' });
    }
  });

  // 4. CEO Weekly Report (1-Page PDF Content)
  app.post('/api/ai/ceo-weekly-report', async (req, res) => {
    try {
      const { companyName, totalSalesFormatted, branches, staffList, departments } = req.body ?? {};
      if (!companyName || !Array.isArray(branches)) {
        res.status(400).json({ error: 'Company report data is required.' });
        return;
      }

      const ai = getAiClient();
      const prompt = [
        `Generate a concise 1-page CEO Weekly Executive Report for ${String(companyName).slice(0, 120)}.`,
        `Total Company Sales: ${String(totalSalesFormatted || 'N/A')}`,
        `Branches: ${JSON.stringify(branches).slice(0, 2500)}`,
        `Staff Performance: ${JSON.stringify(staffList || []).slice(0, 2500)}`,
        `Department Financials: ${JSON.stringify(departments || []).slice(0, 1200)}`,
        `Provide: executiveSummary, bestBranch, worstBranch, top5Staff (names + reason), staffNeedingTraining (names + specific coaching focus), and 3 actionsForNextWeek.`,
      ].join('\n');

      const parsed = await generateStrictJsonWithRetry(
        ai,
        {
          contents: prompt,
          systemInstruction: 'You write crisp, board-ready 1-page executive business reports in clear international English.',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              executiveSummary: { type: Type.STRING },
              bestBranch: { type: Type.STRING },
              worstBranch: { type: Type.STRING },
              top5Staff: { type: Type.ARRAY, items: { type: Type.STRING } },
              staffNeedingTraining: { type: Type.ARRAY, items: { type: Type.STRING } },
              actionsForNextWeek: { type: Type.ARRAY, items: { type: Type.STRING } },
            },
            required: [
              'executiveSummary',
              'bestBranch',
              'worstBranch',
              'top5Staff',
              'staffNeedingTraining',
              'actionsForNextWeek',
            ],
          },
        },
        (obj) => typeof obj.executiveSummary === 'string' && Array.isArray(obj.actionsForNextWeek),
        2
      );

      res.json(parsed);
    } catch {
      res.status(500).json({ error: 'Unable to summarize, try again' });
    }
  });

  // 4b. Meeting Assistant (Agenda, Summary, and Next Actions)
  app.post('/api/ai/meeting-assistant', async (req, res) => {
    try {
      const { businessName, meetingTitle, notes } = req.body ?? {};
      if (!notes || String(notes).trim().length < 5) {
        res.status(400).json({ error: 'Please enter or upload meeting notes first.' });
        return;
      }

      const ai = getAiClient();
      const prompt = [
        `Organization: ${String(businessName || 'Neovox Business').slice(0, 120)}`,
        `Meeting Title Hint: ${String(meetingTitle || 'Team Operations Meeting').slice(0, 120)}`,
        `Raw Meeting Notes:\n${String(notes).slice(0, 6000)}`,
        `Create a structured corporate meeting output containing: title, agenda (array of agenda items), summary (clear executive paragraph), and nextActions (array of { task, owner, deadline }).`,
      ].join('\n\n');

      const parsed = await generateStrictJsonWithRetry(
        ai,
        {
          contents: prompt,
          systemInstruction:
            'You are an executive chief-of-staff converting meeting notes into a crisp agenda, summary, and concrete next actions.',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              title: { type: Type.STRING, description: 'Clear corporate meeting title.' },
              agenda: {
                type: Type.ARRAY,
                items: { type: Type.STRING },
                description: '3 to 6 structured agenda points.',
              },
              summary: { type: Type.STRING, description: 'Concise executive meeting summary.' },
              nextActions: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    task: { type: Type.STRING },
                    owner: { type: Type.STRING },
                    deadline: { type: Type.STRING },
                  },
                  required: ['task', 'owner', 'deadline'],
                },
              },
            },
            required: ['title', 'agenda', 'summary', 'nextActions'],
          },
        },
        (obj) =>
          typeof obj.title === 'string' &&
          Array.isArray(obj.agenda) &&
          typeof obj.summary === 'string' &&
          Array.isArray(obj.nextActions),
        2
      );

      res.json(parsed);
    } catch {
      res.status(500).json({ error: 'Unable to summarize, try again' });
    }
  });

  // 4c. Enterprise Priority AI Assistant
  app.post('/api/ai/enterprise-priority-assistant', async (req, res) => {
    try {
      const { companyName, currencyCode, question, contextSummary } = req.body ?? {};
      if (!companyName || !question) {
        res.status(400).json({ error: 'Company name and executive question are required.' });
        return;
      }

      const ai = getAiClient();
      const prompt = [
        `Company: ${String(companyName).slice(0, 120)} (${String(currencyCode || 'USD')})`,
        `Live Corporate Metrics: ${String(contextSummary || '').slice(0, 2500)}`,
        `Executive Question: ${String(question).slice(0, 600)}`,
        `Return an executive briefing JSON with: answer (concise board-level answer), riskLevel ("Low" | "Moderate" | "Elevated"), and actionPlan (3 concrete steps).`,
      ].join('\n\n');

      const parsed = await generateStrictJsonWithRetry(
        ai,
        {
          contents: prompt,
          systemInstruction: 'You are a Priority Executive AI Chief Strategy Officer advising corporate leadership.',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              answer: { type: Type.STRING },
              riskLevel: { type: Type.STRING },
              actionPlan: { type: Type.ARRAY, items: { type: Type.STRING } },
            },
            required: ['answer', 'riskLevel', 'actionPlan'],
          },
        },
        (obj) => typeof obj.answer === 'string' && Array.isArray(obj.actionPlan),
        2
      );

      res.json(parsed);
    } catch {
      res.status(500).json({ error: 'Unable to summarize, try again' });
    }
  });

  // 5. Stripe / Paystack Trial & Subscription Initiation
  app.post('/api/payments/initiate', (req, res) => {
    const { plan, provider, email, currency } = req.body ?? {};
    const validPlans = ['starter', 'growth', 'business'];
    const validProviders = ['stripe', 'paystack'];

    if (!validPlans.includes(plan) || !validProviders.includes(provider) || !email) {
      res.status(400).json({ error: 'Valid plan, payment provider (Stripe or Paystack), and email are required.' });
      return;
    }

    const reference = `NVX-${provider.toUpperCase()}-${Date.now().toString(36).toUpperCase()}`;
    res.json({
      ok: true,
      reference,
      provider,
      plan,
      currency: currency || (provider === 'paystack' ? 'NGN' : 'USD'),
      trialDays: 7,
      message: `Your 7-day free trial for the ${String(plan).toUpperCase()} plan is active via ${provider === 'stripe' ? 'Stripe' : 'Paystack'}. Reference: ${reference}.`,
    });
  });

  // 6. Enterprise / Corporate Demo Request
  app.post('/api/demo-request', (req, res) => {
    const { companyName, workEmail, country, branchesCount, plan, timezone } = req.body ?? {};
    if (!companyName || !workEmail || !country) {
      res.status(400).json({ error: 'Company name, work email, and country are required.' });
      return;
    }

    const ticketId = `DEMO-${Date.now().toString(36).toUpperCase()}`;
    res.json({
      ok: true,
      ticketId,
      contactEmail: 'neovoxai.official@gmail.com',
      message: `Thank you. Our international onboarding team (${ticketId}) will reach out to ${workEmail} regarding ${companyName} (${branchesCount || 'multi-branch'} in ${country}, ${timezone || 'UTC'}). Direct contact: neovoxai.official@gmail.com.`,
    });
  });

  // Vite in dev, static dist in prod
  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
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
    console.log(`Neovox Business server running on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});

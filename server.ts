import 'dotenv/config';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import express, { type Request, type Response } from 'express';

const PORT = Number(process.env.PORT) || 3000;
const HOST = '0.0.0.0';
const IS_PRODUCTION = process.env.NODE_ENV === 'production';

interface FirebaseAppletConfig {
  apiKey?: string;
  projectId?: string;
}

function loadFirebaseWebApiKey(): string {
  try {
    const configPath = path.resolve(process.cwd(), 'firebase-applet-config.json');
    const raw = fs.readFileSync(configPath, 'utf8');
    const parsed = JSON.parse(raw) as FirebaseAppletConfig;
    return typeof parsed.apiKey === 'string' ? parsed.apiKey.trim() : '';
  } catch {
    return '';
  }
}

const FIREBASE_WEB_API_KEY = loadFirebaseWebApiKey();

function getRazorpayCredentials(): { keyId: string; keySecret: string } {
  return {
    keyId: (process.env.RAZORPAY_KEY_ID || '').trim(),
    keySecret: (process.env.RAZORPAY_KEY_SECRET || '').trim(),
  };
}

interface VerifiedAuthUser {
  uid: string;
  email: string;
}

async function verifyFirebaseBearerToken(req: Request): Promise<VerifiedAuthUser | null> {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return null;
  }
  const idToken = authHeader.slice(7).trim();
  if (!idToken || idToken.length > 4096 || !FIREBASE_WEB_API_KEY) {
    return null;
  }

  try {
    const response = await fetch(
      `https://identitytoolkit.googleapis.com/v1/accounts:lookup?key=${encodeURIComponent(FIREBASE_WEB_API_KEY)}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ idToken }),
        signal: AbortSignal.timeout(8000),
      }
    );

    if (!response.ok) {
      return null;
    }

    const payload = (await response.json()) as {
      users?: Array<{ localId?: string; email?: string; disabled?: boolean }>;
    };
    const account = payload.users?.[0];
    if (!account?.localId || account.disabled) {
      return null;
    }

    return {
      uid: account.localId,
      email: account.email || '',
    };
  } catch {
    return null;
  }
}

function sanitizeNotes(rawNotes: unknown): Record<string, string> {
  if (!rawNotes || typeof rawNotes !== 'object' || Array.isArray(rawNotes)) {
    return {};
  }
  const result: Record<string, string> = {};
  const entries = Object.entries(rawNotes as Record<string, unknown>).slice(0, 6);
  for (const [k, v] of entries) {
    const cleanKey = k.replace(/[^a-zA-Z0-9_]/g, '').slice(0, 32);
    if (!cleanKey) continue;
    const cleanVal = String(v ?? '').trim().slice(0, 120);
    if (cleanVal) {
      result[cleanKey] = cleanVal;
    }
  }
  return result;
}

async function startServer(): Promise<void> {
  const app = express();
  app.disable('x-powered-by');
  app.use(express.json({ limit: '64kb' }));

  // Public gateway readiness check (exposes only public Key ID when configured; never Secret)
  app.get('/api/razorpay/config', (_req: Request, res: Response) => {
    const { keyId, keySecret } = getRazorpayCredentials();
    const configured = Boolean(keyId && keySecret);
    res.setHeader('Cache-Control', 'no-store');
    res.json({
      configured,
      keyId: configured ? keyId : null,
      mode: keyId.startsWith('rzp_live_') ? 'live' : keyId.startsWith('rzp_test_') ? 'test' : 'unknown',
    });
  });

  // Create Razorpay order server-side (authenticated via Firebase ID token)
  app.post('/api/razorpay/create-order', async (req: Request, res: Response) => {
    const authUser = await verifyFirebaseBearerToken(req);
    if (!authUser) {
      res.status(401).json({ error: 'Authentication required to initiate online payment.' });
      return;
    }

    const { keyId, keySecret } = getRazorpayCredentials();
    if (!keyId || !keySecret) {
      res.status(503).json({
        error: 'Razorpay credentials are not configured on the server. Add RAZORPAY_KEY_ID and RAZORPAY_KEY_SECRET in Settings -> Secrets.',
        missingConfig: true,
      });
      return;
    }

    const body = (req.body || {}) as {
      amountInPaise?: unknown;
      receipt?: unknown;
      notes?: unknown;
    };

    const amountInPaise = Number(body.amountInPaise);
    if (
      !Number.isInteger(amountInPaise) ||
      amountInPaise < 100 ||
      amountInPaise > 50000000
    ) {
      res.status(400).json({ error: 'Invalid order amount. Amount must be between ₹1 and ₹5,00,000.' });
      return;
    }

    const rawReceipt = typeof body.receipt === 'string' ? body.receipt : `ak_${Date.now()}`;
    const receipt = rawReceipt.replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 40) || `ak_${Date.now()}`;
    const notes = {
      ...sanitizeNotes(body.notes),
      userId: authUser.uid.slice(0, 64),
      merchant: 'AK Ayurveda Churu',
    };

    try {
      const basicAuth = Buffer.from(`${keyId}:${keySecret}`, 'utf8').toString('base64');
      const rzpResponse = await fetch('https://api.razorpay.com/v1/orders', {
        method: 'POST',
        headers: {
          Authorization: `Basic ${basicAuth}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          amount: amountInPaise,
          currency: 'INR',
          receipt,
          payment_capture: 1,
          notes,
        }),
        signal: AbortSignal.timeout(12000),
      });

      const rzpData = (await rzpResponse.json()) as {
        id?: string;
        amount?: number;
        currency?: string;
        receipt?: string;
        error?: { description?: string; code?: string };
      };

      if (!rzpResponse.ok || !rzpData.id) {
        const gatewayMessage =
          rzpData.error?.description || 'Unable to create Razorpay payment order.';
        res.status(502).json({ error: gatewayMessage });
        return;
      }

      res.setHeader('Cache-Control', 'no-store');
      res.json({
        orderId: rzpData.id,
        amount: rzpData.amount ?? amountInPaise,
        currency: rzpData.currency ?? 'INR',
        keyId,
      });
    } catch {
      res.status(502).json({
        error: 'Could not reach Razorpay gateway. Please check your connection and try again.',
      });
    }
  });

  // Cryptographically verify Razorpay payment signature (HMAC-SHA256 + timingSafeEqual)
  app.post('/api/razorpay/verify-payment', async (req: Request, res: Response) => {
    const authUser = await verifyFirebaseBearerToken(req);
    if (!authUser) {
      res.status(401).json({ error: 'Authentication required to verify payment.' });
      return;
    }

    const { keyId, keySecret } = getRazorpayCredentials();
    if (!keyId || !keySecret) {
      res.status(503).json({
        error: 'Razorpay credentials are not configured on the server.',
        missingConfig: true,
      });
      return;
    }

    const body = (req.body || {}) as {
      razorpay_order_id?: unknown;
      razorpay_payment_id?: unknown;
      razorpay_signature?: unknown;
    };

    const orderId = typeof body.razorpay_order_id === 'string' ? body.razorpay_order_id.trim() : '';
    const paymentId =
      typeof body.razorpay_payment_id === 'string' ? body.razorpay_payment_id.trim() : '';
    const signature =
      typeof body.razorpay_signature === 'string' ? body.razorpay_signature.trim() : '';

    if (
      !/^order_[a-zA-Z0-9]+$/.test(orderId) ||
      orderId.length > 64 ||
      !/^pay_[a-zA-Z0-9]+$/.test(paymentId) ||
      paymentId.length > 64 ||
      !/^[a-fA-F0-9]{64}$/.test(signature)
    ) {
      res.status(400).json({ error: 'Invalid payment verification payload.' });
      return;
    }

    const expectedHex = crypto
      .createHmac('sha256', keySecret)
      .update(`${orderId}|${paymentId}`)
      .digest('hex');

    const expectedBuf = Buffer.from(expectedHex, 'hex');
    const providedBuf = Buffer.from(signature, 'hex');

    const isValid =
      expectedBuf.length === providedBuf.length &&
      crypto.timingSafeEqual(expectedBuf, providedBuf);

    if (!isValid) {
      res.status(400).json({
        verified: false,
        error: 'Payment signature verification failed. Please contact AK Ayurveda support if deducted.',
      });
      return;
    }

    res.setHeader('Cache-Control', 'no-store');
    res.json({
      verified: true,
      razorpayOrderId: orderId,
      razorpayPaymentId: paymentId,
    });
  });

  // Reject unmatched /api/* endpoints with JSON 404 instead of SPA HTML
  app.use('/api', (_req: Request, res: Response) => {
    res.status(404).json({ error: 'API route not found.' });
  });

  if (IS_PRODUCTION) {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req: Request, res: Response) => {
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

  app.listen(PORT, HOST, () => {
    console.log(`AK Ayurveda server running on http://${HOST}:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start AK Ayurveda server:', err instanceof Error ? err.message : err);
  process.exit(1);
});

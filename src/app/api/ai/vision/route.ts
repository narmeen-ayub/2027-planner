import { NextRequest, NextResponse } from 'next/server';
import { resolveProviderConfig, runVisionPrompt } from '@/lib/ai/providers';

export const runtime = 'nodejs';

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { prompt, imageBase64, mimeType, provider, model } = body as {
      prompt?: string;
      imageBase64?: string;
      mimeType?: string;
      provider?: string;
      model?: string;
    };

    if (!imageBase64 || !prompt) {
      return NextResponse.json(
        { error: 'imageBase64 and prompt are required.' },
        { status: 400 }
      );
    }

    const byokKey = req.headers.get('x-ai-api-key') ?? undefined;
    const cfg = resolveProviderConfig(provider, model, byokKey);
    if (!cfg) {
      return NextResponse.json(
        { error: 'NO_API_KEY', message: 'Add an AI API key in Settings or .env.local.' },
        { status: 400 }
      );
    }

    const text = await runVisionPrompt(
      cfg,
      prompt,
      imageBase64,
      mimeType || 'image/jpeg'
    );
    return NextResponse.json({ text });
  } catch (err) {
    const msg = err instanceof Error ? err.message : 'Vision request failed.';
    return NextResponse.json({ error: msg }, { status: 500 });
  }
}

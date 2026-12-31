import { NextRequest, NextResponse } from 'next/server';
import { createTextStream, resolveProviderConfig } from '@/lib/ai/providers';
import { CONCIERGE_SYSTEM_PROMPT } from '@/lib/ai/prompt';

export const runtime = 'nodejs';

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { prompt, context, provider, model } = body as {
      prompt?: string;
      context?: string;
      provider?: string;
      model?: string;
    };

    if (!prompt?.trim()) {
      return NextResponse.json({ error: 'Prompt is required.' }, { status: 400 });
    }

    const byokKey = req.headers.get('x-ai-api-key') ?? undefined;
    const cfg = resolveProviderConfig(provider, model, byokKey);
    if (!cfg) {
      return NextResponse.json(
        {
          error: 'NO_API_KEY',
          message:
            'No AI API key configured for this provider. Add one in Settings or .env.local, or use Copy Prompt.',
        },
        { status: 400 }
      );
    }

    const fullUserPrompt = context
      ? `MY 2027 PLANNER SNAPSHOT\n${context}\n\nMY REQUEST\n${prompt.trim()}`
      : prompt.trim();

    const stream = await createTextStream(
      cfg,
      CONCIERGE_SYSTEM_PROMPT,
      fullUserPrompt
    );

    return new Response(stream, {
      headers: {
        'Content-Type': 'text/plain; charset=utf-8',
        'Cache-Control': 'no-cache, no-transform',
      },
    });
  } catch (err) {
    const msg = err instanceof Error ? err.message : 'AI request failed.';
    return NextResponse.json({ error: msg }, { status: 500 });
  }
}

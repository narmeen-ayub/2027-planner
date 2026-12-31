import type { AIProviderId } from '@/types/planner';
import { AI_PROVIDER_META } from '@/lib/defaults';

export interface ProviderConfig {
  provider: AIProviderId;
  model: string;
  apiKey: string;
}

export function resolveProviderConfig(
  providerInput?: string,
  modelInput?: string,
  byokKey?: string
): ProviderConfig | null {
  const provider: AIProviderId =
    providerInput === 'claude' || providerInput === 'openai' || providerInput === 'gemini'
      ? providerInput
      : 'gemini';

  const envKeyMap: Record<AIProviderId, string | undefined> = {
    gemini: process.env.GEMINI_API_KEY,
    claude: process.env.ANTHROPIC_API_KEY,
    openai: process.env.OPENAI_API_KEY,
  };

  const apiKey = (byokKey?.trim() || envKeyMap[provider]?.trim() || '');
  if (!apiKey) return null;

  const model = modelInput?.trim() || AI_PROVIDER_META[provider].defaultModel;
  return { provider, model, apiKey };
}

export async function createTextStream(
  cfg: ProviderConfig,
  systemPrompt: string,
  userPrompt: string
): Promise<ReadableStream<Uint8Array>> {
  const encoder = new TextEncoder();

  if (cfg.provider === 'gemini') {
    const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(
      cfg.model
    )}:streamGenerateContent?alt=sse&key=${encodeURIComponent(cfg.apiKey)}`;
    const res = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        system_instruction: { parts: [{ text: systemPrompt }] },
        contents: [{ role: 'user', parts: [{ text: userPrompt }] }],
        generationConfig: { temperature: 0.7, maxOutputTokens: 1200 },
      }),
    });
    if (!res.ok || !res.body) {
      const text = await res.text().catch(() => '');
      throw new Error(`Gemini error (${res.status}): ${text.slice(0, 200)}`);
    }
    return parseSseStream(res.body, (json) => {
      const parts = (json as { candidates?: { content?: { parts?: { text?: string }[] } }[] })
        ?.candidates?.[0]?.content?.parts;
      return parts?.map((p) => p.text ?? '').join('') ?? '';
    }, encoder);
  }

  if (cfg.provider === 'claude') {
    const res = await fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-api-key': cfg.apiKey,
        'anthropic-version': '2023-06-01',
      },
      body: JSON.stringify({
        model: cfg.model,
        max_tokens: 1200,
        stream: true,
        system: systemPrompt,
        messages: [{ role: 'user', content: userPrompt }],
      }),
    });
    if (!res.ok || !res.body) {
      const text = await res.text().catch(() => '');
      throw new Error(`Claude error (${res.status}): ${text.slice(0, 200)}`);
    }
    return parseSseStream(res.body, (json) => {
      const ev = json as { type?: string; delta?: { text?: string } };
      return ev.type === 'content_block_delta' ? ev.delta?.text ?? '' : '';
    }, encoder);
  }

  // OpenAI
  const res = await fetch('https://api.openai.com/v1/chat/completions', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${cfg.apiKey}`,
    },
    body: JSON.stringify({
      model: cfg.model,
      stream: true,
      max_tokens: 1200,
      messages: [
        { role: 'system', content: systemPrompt },
        { role: 'user', content: userPrompt },
      ],
    }),
  });
  if (!res.ok || !res.body) {
    const text = await res.text().catch(() => '');
    throw new Error(`OpenAI error (${res.status}): ${text.slice(0, 200)}`);
  }
  return parseSseStream(res.body, (json) => {
    const ev = json as { choices?: { delta?: { content?: string } }[] };
    return ev.choices?.[0]?.delta?.content ?? '';
  }, encoder);
}

function parseSseStream(
  body: ReadableStream<Uint8Array>,
  extractText: (json: unknown) => string,
  encoder: TextEncoder
): ReadableStream<Uint8Array> {
  const decoder = new TextDecoder();
  let buffer = '';

  return new ReadableStream({
    async start(controller) {
      const reader = body.getReader();
      try {
        while (true) {
          const { done, value } = await reader.read();
          if (done) break;
          buffer += decoder.decode(value, { stream: true });
          const lines = buffer.split(/\r?\n/);
          buffer = lines.pop() ?? '';
          for (const line of lines) {
            if (!line.startsWith('data:')) continue;
            const data = line.slice(5).trim();
            if (!data || data === '[DONE]') continue;
            try {
              const json = JSON.parse(data);
              const chunk = extractText(json);
              if (chunk) controller.enqueue(encoder.encode(chunk));
            } catch {
              // Skip partial/non-JSON SSE lines
            }
          }
        }
        controller.close();
      } catch (err) {
        controller.error(err);
      } finally {
        reader.releaseLock();
      }
    },
  });
}

export async function runVisionPrompt(
  cfg: ProviderConfig,
  prompt: string,
  base64Data: string,
  mimeType: string
): Promise<string> {
  if (cfg.provider === 'gemini') {
    const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(
      cfg.model
    )}:generateContent?key=${encodeURIComponent(cfg.apiKey)}`;
    const res = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        contents: [
          {
            role: 'user',
            parts: [
              { text: prompt },
              { inline_data: { mime_type: mimeType, data: base64Data } },
            ],
          },
        ],
      }),
    });
    if (!res.ok) throw new Error(`Gemini vision error (${res.status})`);
    const data = await res.json();
    return data?.candidates?.[0]?.content?.parts?.[0]?.text ?? '';
  }

  if (cfg.provider === 'claude') {
    const res = await fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-api-key': cfg.apiKey,
        'anthropic-version': '2023-06-01',
      },
      body: JSON.stringify({
        model: cfg.model,
        max_tokens: 600,
        messages: [
          {
            role: 'user',
            content: [
              {
                type: 'image',
                source: { type: 'base64', media_type: mimeType, data: base64Data },
              },
              { type: 'text', text: prompt },
            ],
          },
        ],
      }),
    });
    if (!res.ok) throw new Error(`Claude vision error (${res.status})`);
    const data = await res.json();
    return data?.content?.[0]?.text ?? '';
  }

  // OpenAI
  const res = await fetch('https://api.openai.com/v1/chat/completions', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${cfg.apiKey}`,
    },
    body: JSON.stringify({
      model: cfg.model,
      max_tokens: 600,
      messages: [
        {
          role: 'user',
          content: [
            { type: 'text', text: prompt },
            {
              type: 'image_url',
              image_url: { url: `data:${mimeType};base64,${base64Data}` },
            },
          ],
        },
      ],
    }),
  });
  if (!res.ok) throw new Error(`OpenAI vision error (${res.status})`);
  const data = await res.json();
  return data?.choices?.[0]?.message?.content ?? '';
}

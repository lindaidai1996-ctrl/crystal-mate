import type { NextRequest } from 'next/server';
import { ApiError, requireAccount } from '@/lib/api';
import { assistantHttpError, assistantJson, assistantRequestBody } from '@/lib/ai-assistant/http';
import { generateFormulaReply } from '@/lib/price-schemes/formula-assistant';
import { formulaAssistantInputSchema } from '@/lib/price-schemes/formula-assistant-contract';

const active = new Set<string>();
const recent = new Map<string, number>();

export async function POST(request: NextRequest) {
  try {
    const { id } = await requireAccount(request);
    if (request.headers.get('x-assistant-privacy') !== 'off')
      throw new ApiError(403, 'FORMULA_AI_PRIVACY');
    const input = formulaAssistantInputSchema.parse(await assistantRequestBody(request));
    const now = Date.now();
    if (active.has(id) || now - (recent.get(id) ?? 0) < 1500)
      throw new ApiError(429, 'FORMULA_AI_RATE_LIMIT');
    for (const [account, time] of recent) {
      if (now - time > 60_000) recent.delete(account);
    }
    active.add(id);
    recent.set(id, now);
    try {
      return assistantJson(await generateFormulaReply(input, request.signal));
    } finally {
      active.delete(id);
    }
  } catch (error) {
    return assistantHttpError(error);
  }
}

import { beforeEach, describe, expect, it, vi } from 'vitest';
import { NextRequest } from 'next/server';
import { POST } from '@/app/api/price-schemes/formula-assistant/route';
import { auth } from '@/auth';

vi.mock('@/auth', () => ({ auth: vi.fn() }));

const question = {
  kind: 'question',
  text: '5% 是直接上浮还是按成交价扣点？',
  options: ['按成交价扣点 5%，到账等于直售价', '以直售价上浮 5%'],
};
const proposal = {
  kind: 'proposal',
  text: '定价除以扣点后可保留的比例。',
  formula: 'direct / (1 - 5%)',
  rounding: null,
};
const message = '小红书售价加 5%';

function request(input: unknown, privacy = 'off') {
  return new NextRequest('http://localhost/api/price-schemes/formula-assistant', {
    method: 'POST',
    headers: { 'content-type': 'application/json', 'x-assistant-privacy': privacy },
    body: JSON.stringify(input),
  });
}

describe('price scheme formula assistant', () => {
  const authMock = vi.mocked(auth);
  const model = vi.fn<typeof fetch>();
  let account = 0;

  beforeEach(() => {
    account++;
    vi.stubEnv('ASSISTANT_API_KEY', 'test-key');
    vi.stubEnv('ASSISTANT_BASE_URL', 'https://text.example.test');
    vi.stubGlobal('fetch', model);
    model.mockReset();
    authMock.mockResolvedValue({
      user: { id: String(account), name: 'admin' },
      expires: '2099-01-01',
    } as never);
  });

  function reply(output: unknown) {
    model.mockResolvedValueOnce(
      Response.json({
        choices: [{ finish_reason: 'stop', message: { content: JSON.stringify(output) } }],
      }),
    );
  }

  it('returns a clarification and forwards only the formula conversation on follow-up', async () => {
    reply(question);
    const first = await POST(request({ locale: 'zh', message, history: [] }));
    expect(first.status).toBe(200);
    expect(first.headers.get('cache-control')).toBe('private, no-store');
    expect(await first.json()).toEqual(question);

    authMock.mockResolvedValue({
      user: { id: 'follow-up', name: 'admin' },
      expires: '2099-01-01',
    } as never);
    reply(proposal);
    const clarification = question.options[0];
    const second = await POST(
      request({ locale: 'zh', message: clarification, history: [{ message, reply: question }] }),
    );
    expect(await second.json()).toEqual(proposal);
    const body = JSON.parse(String(model.mock.calls[1][1]?.body));
    expect(body.messages.slice(1)).toEqual([
      { role: 'user', content: message },
      { role: 'assistant', content: JSON.stringify(question) },
      { role: 'user', content: clarification },
    ]);
  });

  it('rejects unsupported model syntax and releases the request after failure', async () => {
    reply({ ...proposal, formula: 'max(direct, cost)' });
    const input = { locale: 'zh', message, history: [] };
    const response = await POST(request(input));
    expect(response.status).toBe(502);
    expect(await response.json()).toEqual({ error: 'FORMULA_AI_INVALID_RESULT' });
    const timestamp = vi.spyOn(Date, 'now').mockReturnValue(Date.now() + 2000);
    try {
      reply(proposal);
      expect((await POST(request(input))).status).toBe(200);
    } finally {
      timestamp.mockRestore();
    }
  });

  it('requires authentication and explicit privacy opt-out and rejects extra product data', async () => {
    const input = { locale: 'zh', message, history: [] };
    expect((await POST(request(input, 'on'))).status).toBe(403);
    expect((await POST(request({ ...input, productId: 'test' }))).status).toBe(400);
    authMock.mockResolvedValue(null as never);
    expect((await POST(request(input))).status).toBe(401);
    expect(model).not.toHaveBeenCalled();
  });
});

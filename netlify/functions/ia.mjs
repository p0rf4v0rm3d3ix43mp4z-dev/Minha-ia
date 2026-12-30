export default async (req) => {
  if (req.method !== 'POST') return new Response('', { status: 405 });
  let b;
  try { b = await req.json(); } catch { return new Response('', { status: 400 }); }
  if ('code' in b) return Response.json({ dev: !!process.env.DEV_CODE && b.code === process.env.DEV_CODE });
  const m = b.messages;
  if (!Array.isArray(m) || !m.length || JSON.stringify(m).length > 200000) return new Response('', { status: 400 });
  const model = process.env.GEMINI_MODEL || 'gemini-flash-latest';
  const r = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${model}:streamGenerateContent?alt=sse`, {
    method: 'POST',
    headers: { 'content-type': 'application/json', 'x-goog-api-key': process.env.GEMINI_API_KEY },
    body: JSON.stringify({ contents: m.map(x => ({ role: x.role === 'assistant' ? 'model' : 'user', parts: [{ text: String(x.content) }] })) })
  });
  return new Response(r.body, { status: r.status, headers: { 'content-type': 'text/event-stream' } });
};
export const config = { path: '/api/ia', rateLimit: { windowLimit: 20, windowSize: 60, aggregateBy: ['ip', 'domain'] } };

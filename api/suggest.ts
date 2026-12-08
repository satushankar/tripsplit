// Vercel function: travel tips from Gemini. Suggestions only — never used for money.
// Free tier models get busy (503) — try the next one instead of failing.
const MODELS = (process.env.GEMINI_MODELS ?? 'gemini-flash-latest,gemini-2.5-flash,gemini-flash-lite-latest').split(',')

export async function GET(req: Request) {
  const u = new URL(req.url)
  const place = (u.searchParams.get('place') ?? '').slice(0, 80)
  const next = (u.searchParams.get('next') ?? '').slice(0, 80)
  const mode = (u.searchParams.get('mode') ?? '').slice(0, 10)
  if (!place) return Response.json({ error: 'place required' }, { status: 400 })
  if (!process.env.GEMINI_API_KEY) return Response.json({ error: 'not configured' }, { status: 503 })

  const prompt = `You are a concise Indian travel guide. For a group visiting "${place}", give:
- 3 must-see places (one line each)
- 3 local foods to try (one line each)
${next ? `- Typical travel time from ${place} to ${next} by ${mode}, one line` : ''}
Plain text with "•" bullets and short section titles. Max 120 words. No markdown symbols like * or #.`
  for (const model of MODELS) {
    try {
      const r = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`, {
        method: 'POST', signal: AbortSignal.timeout(8000),
        headers: { 'Content-Type': 'application/json', 'x-goog-api-key': process.env.GEMINI_API_KEY },
        body: JSON.stringify({ contents: [{ parts: [{ text: prompt }] }], generationConfig: { maxOutputTokens: 400, temperature: 0.6 } }),
      })
      if (!r.ok) continue
      const d = await r.json()
      const text = d.candidates?.[0]?.content?.parts?.map((p: { text?: string }) => p.text ?? '').join('').trim()
      if (text) return Response.json({ text, model }, { headers: { 'Cache-Control': 's-maxage=86400' } })
    } catch { /* timeout → next model */ }
  }
  return Response.json({ error: 'busy' }, { status: 503 })
}

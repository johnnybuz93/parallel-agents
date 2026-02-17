// ═══════════════════════════════════════
// /api/agent.js — Stateless agent runner
// Each call: prompt + agentIdx → DeepSeek → code + score
// ═══════════════════════════════════════

const AGENT_ROLES = [
  { id:1, lang:'Rust', system:'You are a systems programming expert. Write a Rust solution. Focus on memory safety, zero-cost abstractions, performance. Output ONLY code — no markdown fences, no explanations. Max 50 lines.' },
  { id:2, lang:'Python', system:'You are a Python architect. Write clean, Pythonic code. Use type hints, dataclasses, async/await. Focus on readability and elegance. Output ONLY code — no markdown fences, no explanations. Max 50 lines.' },
  { id:3, lang:'TypeScript', system:'You are a TypeScript/Node.js expert. Use modern ESM, generics, strict types. Focus on developer experience. Output ONLY code — no markdown fences, no explanations. Max 50 lines.' },
  { id:4, lang:'Go', system:'You are a Go performance engineer. Write idiomatic Go with goroutines, channels, minimal allocations. Output ONLY code — no markdown fences, no explanations. Max 50 lines.' },
  { id:5, lang:'Tests', system:'You are a QA automation expert. Write comprehensive tests for the given task. Cover edge cases, error paths, benchmarks. Output ONLY code — no markdown fences, no explanations. Max 50 lines.' },
  { id:6, lang:'C++', system:'You are a C++ performance expert. Write modern C++20 with concepts, ranges, coroutines. Focus on zero-overhead. Output ONLY code — no markdown fences, no explanations. Max 50 lines.' },
  { id:7, lang:'Design', system:'You are a software architect. Design optimal solution with clear interfaces, SOLID principles. Well-commented TypeScript. Output ONLY code — no markdown fences, no explanations. Max 50 lines.' },
  { id:8, lang:'Kotlin', system:'You are a JVM expert. Write Kotlin with coroutines, sealed classes, functional patterns. Focus on production-readiness. Output ONLY code — no markdown fences, no explanations. Max 50 lines.' }
];

function scoreCode(code) {
  let score = 60;
  const lines = code.split('\n').filter(l => l.trim()).length;
  if (lines >= 10 && lines <= 50) score += 8;
  if (/try|catch|except|Error|Result<|unwrap_or/i.test(code)) score += 7;
  if (/interface|type |struct |class |enum |trait /i.test(code)) score += 5;
  const comments = (code.match(/\/\/|#|\/\*/g) || []).length;
  if (comments >= 2 && comments <= 10) score += 4;
  if (/async|await|Promise|Future|goroutine|tokio/i.test(code)) score += 5;
  if (/import|require|use |from /i.test(code)) score += 3;
  if (/auth|token|jwt|encrypt|hash|sanitize/i.test(code)) score += 6;
  score += Math.floor(Math.random() * 8) - 3;
  return Math.min(99, Math.max(50, score));
}

export default async function handler(req, res) {
  // CORS
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
  if (req.method === 'OPTIONS') return res.status(200).end();
  if (req.method !== 'POST') return res.status(405).json({ error: 'POST only' });

  const { prompt, agentIdx } = req.body;
  const idx = parseInt(agentIdx);
  if (!prompt || idx < 0 || idx > 7) return res.status(400).json({ error: 'Bad params' });

  const agent = AGENT_ROLES[idx];
  const DEEPSEEK_KEY = process.env.DEEPSEEK_API_KEY;
  const start = Date.now();

  try {
    const response = await fetch('https://api.deepseek.com/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${DEEPSEEK_KEY}`
      },
      body: JSON.stringify({
        model: 'deepseek-chat',
        messages: [
          { role: 'system', content: agent.system },
          { role: 'user', content: prompt }
        ],
        max_tokens: 800,
        temperature: 0.7 + (idx * 0.05)
      })
    });

    const data = await response.json();
    let code = data.choices?.[0]?.message?.content || '';
    code = code.replace(/```[\w]*\n?/g, '').replace(/```$/g, '').trim();
    const tokens = data.usage?.total_tokens || Math.floor(code.length / 4);
    const latencyMs = Date.now() - start;
    const score = scoreCode(code);

    return res.status(200).json({
      agentIdx: idx,
      code,
      tokens,
      latencyMs,
      score,
      status: 'done'
    });

  } catch (err) {
    return res.status(200).json({
      agentIdx: idx,
      code: '',
      tokens: 0,
      latencyMs: Date.now() - start,
      score: 0,
      status: 'error',
      error: err.message
    });
  }
}

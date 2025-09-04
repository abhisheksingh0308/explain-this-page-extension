
callLLM() function:

import { TEMPLATES } from '../lib/promptTemplates.js';

const HARDCODED_OPENAI_KEY = 'YOUR_HARDCODED_API_KEY_HERE';

export async function callLLM({ action, mode, text }) {
  // Use hardcoded key instead of loading from Chrome storage
  const OPENAI_KEY = HARDCODED_OPENAI_KEY;

  // Check for required API key in cloud mode
  if (mode === 'cloud' && !OPENAI_KEY) {
    throw { code: 'NO_KEY', message: 'Missing API key' };
  }

  // Guard: trim very long input text
  const MAX_CHARS = 8000;
  let input = text || '';
  let trimmed = false;
  if (input.length > MAX_CHARS) {
    input = input.slice(0, MAX_CHARS);
    trimmed = true;
  }

  // Build prompt from templates based on the action
  const prompt = action === 'EXPLAIN' ? TEMPLATES.explain(input) : TEMPLATES.bullets3(input);

  // Local mode - simple heuristic summary or explanation
  if (mode === 'local') {
    if (action === 'EXPLAIN') {
      const sentences = input.split('. ').slice(0, 4).join('. ');
      return {
        answer: sentences + (trimmed ? '\n\n(Trimmed for length)' : ''),
        latencyMs: 0,
        trimmed
      };
    } else {
      const bullets = input.split('. ').slice(0, 3).join('.\n- ');
      return {
        answer: '- ' + bullets + (trimmed ? '\n(Trimmed)' : ''),
        latencyMs: 0,
        trimmed
      };
    }
  }

  // Cloud mode - call OpenAI API
  const startTime = performance.now();
  try {
    const response = await fetch('https://api.openai.com/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${OPENAI_KEY}`,
      },
      body: JSON.stringify({
        model: 'gpt-4o-mini',
        messages: [
          { role: 'system', content: 'Answer only from the provided text.' },
          { role: 'user', content: prompt },
        ],
      }),
    });
    if (!response.ok) {
      throw { code: 'NETWORK', message: `HTTP ${response.status}` };
    }
    const json = await response.json();
    const endTime = performance.now();
    return {
      answer: json.choices?.[0]?.message?.content || '(no content)',
      latencyMs: Math.round(endTime - startTime),
      trimmed,
    };
  } catch (error) {
    if (!error.code) {
      throw { code: 'OTHER', message: error.message || 'Unknown error' };
    }
    throw error;
  }
}
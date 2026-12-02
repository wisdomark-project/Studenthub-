// Netlify function: netlify/functions/questions.js
// Set the environment variable ALOC_TOKEN in Netlify (Site settings > Environment variables).
// Provider: ALOC v2 (https://questions.aloc.com.ng). To switch providers later,
// only change PROVIDER_URL / headers / normalize() below.

const PROVIDER_URL = 'https://questions.aloc.com.ng/api/v2/m';

const normalize = (q, subject) => ({
  id: q.id,
  question: q.question,
  passage: q.section && q.hasPassage ? q.section : '',
  options: Object.fromEntries(Object.entries(q.option || {}).filter(([, v]) => v)),
  answer: (q.answer || '').toLowerCase(),
  solution: q.solution || '',
  image: q.image || '',
  exam: q.examtype || '',
  year: q.examyear || '',
  subject
});

exports.handler = async (event) => {
  const { subject = 'mathematics', type = '', year = '' } = event.queryStringParameters || {};
  const params = new URLSearchParams({ subject });
  if (type) params.set('type', type);
  if (year) params.set('year', year);

  try {
    const r = await fetch(`${PROVIDER_URL}?${params}`, {
      headers: { AccessToken: process.env.ALOC_TOKEN || '', Accept: 'application/json' }
    });
    const j = await r.json();
    const raw = Array.isArray(j.data) ? j.data : (j.data ? [j.data] : []);
    return {
      statusCode: r.ok ? 200 : r.status,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(r.ok ? { data: raw.map((q) => normalize(q, subject)) } : { error: j.message || 'Provider error' })
    };
  } catch (e) {
    return { statusCode: 502, headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ error: 'Could not reach question provider' }) };
  }
};

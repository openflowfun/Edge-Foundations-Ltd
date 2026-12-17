// Cloudflare Pages Function: POST /api/enquiry
// Sends the "Send us your plans" form to Edge Foundations via Resend.
// Env vars (Cloudflare Pages > Settings > Environment variables):
//   RESEND_API_KEY  - Resend API key (secret)
//   ENQUIRY_TO      - where enquiries go, e.g. josh@edgefoundations.co.nz
//   ENQUIRY_FROM    - verified sender, e.g. "Edge Foundations <website@edgefoundations.co.nz>"
const MAX_FILE = 10 * 1024 * 1024;
const MAX_TOTAL = 30 * 1024 * 1024;
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

function b64(buf) {
  let s = '';
  const bytes = new Uint8Array(buf);
  for (let i = 0; i < bytes.length; i += 0x8000) s += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  return btoa(s);
}

export async function onRequestPost({ request, env }) {
  const json = (body, status = 200) => new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json' } });
  if (!env.RESEND_API_KEY || !env.ENQUIRY_TO || !env.ENQUIRY_FROM) return json({ error: 'Email is not set up yet' }, 503);

  let form;
  try { form = await request.formData(); } catch { return json({ error: 'Bad form' }, 400); }
  const f = k => (form.get(k) || '').toString().trim().slice(0, 2000);
  const name = f('name'), phone = f('phone'), email = f('email');
  if (!name || !phone || !/^\S+@\S+\.\S+$/.test(email)) return json({ error: 'Name, phone and email are required' }, 422);

  const attachments = [];
  let total = 0;
  for (const file of form.getAll('plans')) {
    if (!(file instanceof File) || !file.size) continue;
    if (file.size > MAX_FILE) return json({ error: `${file.name} is over 10 MB` }, 413);
    total += file.size;
    if (total > MAX_TOTAL) return json({ error: 'Attachments are over 30 MB in total' }, 413);
    attachments.push({ filename: file.name.slice(0, 120), content: b64(await file.arrayBuffer()) });
  }

  const rows = [['Name', name], ['Phone', phone], ['Email', email], ['Site', f('site')], ['Building', f('type')], ['Message', f('message')]];
  const html = `<h2 style="font-family:Arial">New enquiry from the website</h2><table cellpadding="6" style="font-family:Arial;font-size:14px">${rows.map(([k, v]) => `<tr><td><b>${k}</b></td><td>${esc(v).replace(/\n/g, '<br>')}</td></tr>`).join('')}</table><p style="font-family:Arial;font-size:13px;color:#666">${attachments.length} plan file(s) attached.</p>`;

  const r = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: { Authorization: `Bearer ${env.RESEND_API_KEY}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({ from: env.ENQUIRY_FROM, to: [env.ENQUIRY_TO], reply_to: email, subject: `Website enquiry: ${name} (${f('type') || 'foundation'})`, html, attachments })
  });
  if (!r.ok) return json({ error: 'Could not send right now' }, 502);
  return json({ ok: true });
}

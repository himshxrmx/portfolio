/* Ask about my work: a small chat panel. Answers come from contact-api/chat (a Lambda that asks
   Amazon Ergo on Bedrock, using only my project notes). Loaded the first time someone opens it.
   Answers are shown with textContent only: nothing the model writes is ever treated as HTML. */
(() => {
  const css = `
.chat{position:fixed;inset:0;z-index:172;display:flex;justify-content:center;align-items:center;padding:4vh 4vw;background:rgba(10,10,10,.42);backdrop-filter:blur(3px)}
.chat[hidden]{display:none}
.chat-box{width:min(620px,100%);height:min(680px,92vh);display:flex;flex-direction:column;background:var(--paper);color:var(--ink);border:1px solid rgba(var(--ink-rgb),.25);border-radius:10px;box-shadow:0 30px 80px rgba(0,0,0,.35);overflow:hidden;animation:chatIn .22s cubic-bezier(.2,.8,.2,1)}
@keyframes chatIn{from{opacity:0;transform:translateY(10px) scale(.98)}}
.chat-head{display:flex;justify-content:space-between;align-items:flex-start;gap:16px;padding:18px 20px 12px;border-bottom:2px solid var(--ink)}
.chat-head small{display:block;font:500 11px "IBM Plex Mono",monospace;letter-spacing:.3em;text-transform:uppercase;color:var(--red);margin-bottom:6px}
.chat-head h2{font:800 clamp(24px,3vw,32px)/1.05 "Shippori Mincho B1",serif}
.chat-x{flex:none;width:36px;height:36px;border-radius:50%;border:1px solid rgba(var(--ink-rgb),.3);display:grid;place-items:center;font:400 20px/1 system-ui,sans-serif;color:var(--ink)}
.chat-x:hover{border-color:var(--ink)}
.chat-note{padding:10px 20px;font:400 12px/1.5 "IBM Plex Mono",monospace;color:var(--grey);border-bottom:1px solid rgba(var(--ink-rgb),.15)}
.chat-log{flex:1;overflow-y:auto;overscroll-behavior:contain;padding:6px 20px 14px}
.msg{padding:12px 0;border-bottom:1px solid rgba(var(--ink-rgb),.12)}
.msg b{display:block;font:500 11px "IBM Plex Mono",monospace;letter-spacing:.24em;text-transform:uppercase;color:var(--grey);margin-bottom:4px}
.msg.bot b{color:var(--red)}
.msg p{white-space:pre-wrap;overflow-wrap:anywhere;line-height:1.6;font-size:16px;color:var(--ink2)}
.msg.me p{color:var(--ink)}
.msg.err p{color:var(--red)}
.msg.wait p{color:var(--grey);font-family:"IBM Plex Mono",monospace;font-size:13px}
.chat-sug{padding:14px 0 4px}
.chat-sug p{font:500 11px "IBM Plex Mono",monospace;letter-spacing:.24em;text-transform:uppercase;color:var(--grey);margin-bottom:8px}
.chat-sug button{display:block;width:100%;text-align:left;padding:11px 0;border-bottom:1px solid rgba(var(--ink-rgb),.12);font:700 17px/1.35 "Shippori Mincho B1",serif;color:var(--ink);transition:color .25s,padding .35s cubic-bezier(.2,.8,.2,1)}
.chat-sug button:hover,.chat-sug button:focus-visible{color:var(--red);padding-left:8px;outline:none}
.chat-in{display:flex;align-items:flex-end;gap:12px;padding:12px 20px 16px;border-top:2px solid var(--ink)}
.chat-in textarea{flex:1;min-width:0;resize:none;overflow-y:hidden;max-height:120px;border:0;border-bottom:1.5px solid rgba(var(--ink-rgb),.35);background:var(--paper);color:var(--ink);font:400 16px/1.5 "Zen Kaku Gothic New",system-ui,sans-serif;padding:8px 2px;outline:none}
.chat-in textarea:focus{border-color:var(--red)}
.cc .chat-in textarea{cursor:text}
.chat-in button{flex:none;padding:11px 20px;border-radius:6px;background:var(--red);color:#f6f2ea;font:500 12px "IBM Plex Mono",monospace;letter-spacing:.2em;text-transform:uppercase}
.chat-in button:disabled{opacity:.55}
.chat button:focus-visible{outline:2px solid var(--ink);outline-offset:3px}
@media (max-width:560px){.chat{padding:0;align-items:stretch}.chat-box{height:100%;border-radius:0;border:0}}`;

  const SUGGEST = ['What has Him built on AWS?', 'Tell me about Sift in two lines', 'Is Him open to internships?', 'Which project has the most interesting result?'];
  let root, log, input, send, endpoint = '', email = '', back = null, busy = false;
  let history = [], ctx = ''; /* the server signs the history; we only hand it back */
  const q = s => root.querySelector(s);

  function build() {
    const st = document.createElement('style'); st.textContent = css; document.head.append(st);
    root = document.createElement('div');
    root.className = 'chat'; root.hidden = true;
    root.setAttribute('role', 'dialog'); root.setAttribute('aria-modal', 'true'); root.setAttribute('aria-labelledby', 'chatTitle');
    root.innerHTML = `<div class="chat-box">
      <div class="chat-head"><div><small>Ask about my work</small><h2 id="chatTitle">What do you want to know?</h2></div><button class="chat-x" type="button" aria-label="Close the chat">×</button></div>
      <p class="chat-note">An AI (Amazon Ergo) writes these answers from my project notes. It can get things wrong, so check anything important with me.</p>
      <div class="chat-log" aria-live="polite"></div>
      <form class="chat-in"><textarea rows="1" maxlength="500" placeholder="Ask about a project, skills or internships" aria-label="Your question"></textarea><button type="submit">Ask</button></form>
    </div>`;
    document.body.append(root);
    log = q('.chat-log'); input = q('textarea'); send = q('.chat-in button');
    q('.chat-x').addEventListener('click', close);
    root.addEventListener('mousedown', e => { if (e.target === root) close(); });
    q('.chat-in').addEventListener('submit', e => { e.preventDefault(); ask(input.value); });
    input.addEventListener('keydown', e => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); ask(input.value); } });
    input.addEventListener('input', grow);
    document.addEventListener('keydown', e => {
      if (root.hidden) return;
      if (e.key === 'Escape') { e.stopPropagation(); close(); }
      else if (e.key === 'Tab') { /* keep focus inside the panel */
        const f = [...root.querySelectorAll('button,textarea')].filter(el => !el.disabled && el.offsetParent !== null);
        const i = f.indexOf(document.activeElement); e.preventDefault();
        f[(i + (e.shiftKey ? -1 : 1) + f.length) % f.length].focus();
      }
    }, true);
    suggestions();
  }
  function grow() { input.style.height = 'auto'; input.style.height = Math.min(120, input.scrollHeight) + 'px'; input.style.overflowY = input.scrollHeight > 120 ? 'auto' : 'hidden'; }
  function suggestions() {
    const box = document.createElement('div'); box.className = 'chat-sug';
    const p = document.createElement('p'); p.textContent = 'Try one of these'; box.append(p);
    SUGGEST.forEach(s => { const b = document.createElement('button'); b.type = 'button'; b.textContent = s; b.addEventListener('click', () => ask(s)); box.append(b); });
    log.append(box);
  }
  function add(kind, label, text) {
    const m = document.createElement('div'), b = document.createElement('b'), p = document.createElement('p');
    m.className = 'msg ' + kind; b.textContent = label; p.textContent = text; m.append(b, p);
    log.append(m); log.scrollTop = log.scrollHeight; return m;
  }

  async function ask(text) {
    const question = text.trim().slice(0, 500);
    if (!question || busy) return;
    const sug = q('.chat-sug'); if (sug) sug.remove();
    busy = true; send.disabled = true; input.value = ''; grow();
    add('me', 'You', question);
    const wait = add('bot wait', 'Answer', 'Thinking...');
    let msg = "I couldn't get an answer just now. Try again in a minute.", kind = 'bot err', label = 'Answer';
    try {
      const r = await fetch(endpoint, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ question, history, ctx }) });
      const j = await r.json().catch(() => ({}));
      if (r.ok && j.answer) {
        msg = j.answer; kind = 'bot'; label = j.mock ? 'Answer (test mode)' : 'Answer';
        if (Array.isArray(j.history) && typeof j.ctx === 'string') { history = j.history; ctx = j.ctx; }
      } else if (r.status === 429 && j.scope) {
        msg = j.scope === 'site' ? `The chat has answered all it can for today. You can email me at ${email}.` : `That's the most questions I can take from you today. Email me at ${email} and I'll answer myself.`;
      } else if (r.status === 429) msg = 'Too many questions at once. Give it a few seconds.';
      else if (r.status === 403) msg = 'This chat only works on my own site.';
      else if (r.status === 503) msg = `The chat is switched off right now. You can email me at ${email}.`;
    } catch (_) {}
    wait.remove(); add(kind, label, msg);
    busy = false; send.disabled = false; input.focus();
  }

  function open(opts) {
    endpoint = opts.endpoint; email = opts.email || '';
    if (!root) build();
    back = document.activeElement; root.hidden = false;
    document.documentElement.classList.add('chat-on');
    requestAnimationFrame(() => input.focus());
  }
  function close() {
    if (!root || root.hidden) return;
    root.hidden = true; document.documentElement.classList.remove('chat-on');
    if (back && back.focus) back.focus({ preventScroll: true });
  }
  window.AskSite = { open, close };
})();

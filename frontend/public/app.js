(() => {
  const API = 'http://127.0.0.1:8000';
  const $ = (s, r=document) => r.querySelector(s);
  const esc = (s) => String(s ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const btn = $('#mobile-menu-btn'), menu = $('#mobile-menu');
  if (btn && menu) btn.addEventListener('click', () => { const hidden=menu.classList.contains('hidden'); menu.classList.toggle('hidden'); btn.setAttribute('aria-expanded',String(hidden)); });

  // Submit questions to the deterministic FastAPI inference engine.
  const form = $('#question-form');
  if (form) form.addEventListener('submit', async (e) => {
    e.preventDefault(); e.stopImmediatePropagation();
    const question = ($('#question-input')?.value || '').trim();
    const category = $('#category-select')?.value || '';
    const error = $('#question-error');
    if (!question) { error?.classList.remove('hidden'); return; }
    error?.classList.add('hidden');
    const submit = form.querySelector('button[type="submit"]');
    const original = submit?.innerHTML;
    if (submit) { submit.disabled=true; submit.textContent='Evaluating rules…'; }
    try {
      const res = await fetch(`${API}/api/ask`, {method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({question,category})});
      if (!res.ok) throw new Error(`API returned ${res.status}`);
      const data = await res.json(); localStorage.setItem('legalmate:last-result',JSON.stringify(data));
      location.href='/pages/results.html';
    } catch (err) {
      alert('Could not connect to the LegalMate AI backend. Please start the backend and try again. Details: '+err.message);
      if (submit) { submit.disabled=false; submit.innerHTML=original; }
    }
  }, true);

  // Dashboard quick question form.
  const dashForm = document.querySelector('form[action*="AskLegalQuestion"]');
  if (dashForm) dashForm.addEventListener('submit', (e) => {
    e.preventDefault(); const q=$('#dashboard-search')?.value?.trim();
    if (q) { sessionStorage.setItem('legalmate:prefill',q); location.href='/pages/ask.html'; }
  });
  if ($('#question-input') && sessionStorage.getItem('legalmate:prefill')) {
    $('#question-input').value=sessionStorage.getItem('legalmate:prefill'); sessionStorage.removeItem('legalmate:prefill');
  }

  // Result page: show a concise, user-friendly result and keep technical reasoning optional.
  if (location.pathname.endsWith('/results.html')) {
    let d=null; try { d=JSON.parse(localStorage.getItem('legalmate:last-result')||'null'); } catch {}
    if (d) {
      const main=$('main');
      const conditions=d.rule?.conditions||[];
      const facts=d.facts||[];
      const ruleId=d.rule?.id||'';
      const status=d.matched ? 'Rule matched' : 'No matching rule';
      const conditionSummary=d.matched && conditions.length
        ? `${conditions.length}/${conditions.length} required conditions satisfied`
        : (d.matched ? 'Required conditions satisfied' : 'No rule conditions were fully matched');
      const factMarkup=facts.length
        ? `<div class="flex flex-wrap gap-2">${facts.map(x=>`<span class="font-mono text-mono-sm px-2 py-1 rounded bg-surface-container text-secondary">${esc(x)}</span>`).join('')}</div>`
        : '<p class="text-body-md text-on-surface-variant">No facts were confidently identified.</p>';
      const reasoning=d.matched
        ? `The system identified the relevant facts in your question and matched them with ${esc(ruleId)} in the selected knowledge-base category.`
        : 'The system could not identify a rule whose required conditions matched your question. This does not mean that no legal remedy exists.';
      main.innerHTML=`<div class="max-w-5xl mx-auto px-4 sm:px-6 py-8 flex flex-col gap-6">
        <nav aria-label="Breadcrumb" class="flex items-center gap-2 font-label text-label-md text-on-surface-variant"><a href="/pages/dashboard.html" class="hover:text-secondary">Dashboard</a><span>/</span><a href="/pages/ask.html" class="hover:text-secondary">Ask a Legal Question</a><span>/</span><span class="text-secondary font-semibold">Analysis Result</span></nav>
        <section class="bg-surface-lowest border border-outline-variant rounded-xl p-6 shadow-sm flex flex-col gap-4">
          <div class="flex flex-wrap items-center justify-between gap-3"><h1 class="font-headline text-headline-md text-secondary">LegalMate AI — Analysis Result</h1><span class="font-label text-label-md px-3 py-1 rounded-full ${d.matched?'bg-success-container text-on-success-container':'bg-warning-container text-on-warning-container'}">${status}</span></div>
          <p class="font-body text-body-lg text-on-surface">${esc(d.question)}</p>
          <p class="font-label text-label-md text-on-surface-variant">Category: ${esc(d.category||'Not selected')}</p>
          ${ruleId?`<div class="flex flex-wrap items-center gap-2"><span class="font-mono text-mono-sm px-3 py-1 rounded-full bg-primary-container text-on-primary-container">Matched Rule: ${esc(ruleId)}</span><span class="font-label text-label-md text-on-surface-variant">${conditionSummary}</span></div>`:''}
          <div class="rounded-lg bg-surface-container-low p-4"><h2 class="font-title text-title-md text-secondary mb-2">General Educational Guidance</h2><p class="font-body text-body-md text-on-surface">${esc(d.answer)}</p></div>
          <div><h2 class="font-title text-title-md text-secondary mb-2">Why this result?</h2><p class="font-body text-body-md text-on-surface-variant">${reasoning}</p></div>
          <details class="border border-outline-variant rounded-lg p-4">
            <summary class="cursor-pointer font-title text-title-md text-secondary">View expert-system reasoning</summary>
            <div class="pt-4 flex flex-col gap-4">
              <div><h3 class="font-title text-title-sm text-secondary mb-2">Extracted facts</h3>${factMarkup}</div>
              ${ruleId?`<div><h3 class="font-title text-title-sm text-secondary mb-2">Matched IF–THEN rule</h3><p class="font-mono text-mono-sm text-secondary">${esc(ruleId)} · ${esc(d.rule.title||'')}</p><p class="font-body text-body-md text-on-surface-variant mt-2"><strong>IF</strong> ${esc(conditions.join(' AND '))}<br><strong>THEN</strong> ${esc(d.rule.conclusion||d.rule.action||'Provide the associated educational guidance.')}</p></div>`:''}
              <div><h3 class="font-title text-title-sm text-secondary mb-2">Inference trace</h3><ol class="list-decimal pl-5 space-y-1 text-body-md text-on-surface-variant">${(d.trace||[]).map(x=>`<li>${esc(x)}</li>`).join('')||'<li>Question analysed against the available knowledge-base rules.</li>'}</ol></div>
              <p class="font-label text-label-md text-on-surface-variant">Pipeline: Question → Fact Extraction → Knowledge Base → Rule Matching → Inference → Answer</p>
            </div>
          </details>
          <p class="font-label text-label-md text-on-surface-variant">${esc(d.disclaimer||'This is general legal awareness information for educational purposes only, not professional legal advice.')}</p>
          <div class="flex flex-wrap gap-3"><a href="/pages/ask.html" class="inline-flex items-center justify-center rounded-lg bg-primary px-4 py-2 font-label text-label-lg text-white">Ask another question</a><a href="/pages/knowledge-base.html" class="inline-flex items-center justify-center rounded-lg border border-outline-variant px-4 py-2 font-label text-label-lg text-secondary">Explore Knowledge Base</a></div>
        </section>
      </div>`;
    }
  }

  // FAQ category buttons, accordion and search behavior.
  const faqSearch=$('#faq-search'), faqList=$('#faq-list');
  let activeCat='all';
  const filterFaqs=()=>{ if(!faqList)return; const q=(faqSearch?.value||'').toLowerCase(); let visible=0; faqList.querySelectorAll('article, .faq-item, [data-category]').forEach(el=>{ const cat=el.dataset.category||''; const showCat=activeCat==='all'||cat===activeCat; const showText=!q||el.textContent.toLowerCase().includes(q); el.classList.toggle('hidden',!(showCat&&showText)); if(showCat&&showText)visible++; }); const empty=$('#faq-empty'); if(empty)empty.classList.toggle('hidden',visible>0); };
  document.querySelectorAll('.cat-btn').forEach(b=>b.addEventListener('click',()=>{activeCat=b.dataset.cat||'all';document.querySelectorAll('.cat-btn').forEach(x=>x.classList.remove('bg-primary-container','text-on-primary-container'));b.classList.add('bg-primary-container','text-on-primary-container');filterFaqs();}));
  faqSearch?.addEventListener('input',filterFaqs);
  document.querySelectorAll('.faq-toggle').forEach(b=>b.addEventListener('click',()=>{const expanded=b.getAttribute('aria-expanded')==='true';b.setAttribute('aria-expanded',String(!expanded));const content=b.parentElement?.querySelector('[data-faq-answer], .faq-answer');if(content)content.classList.toggle('hidden',expanded);}));

  // Feedback buttons.
  document.querySelectorAll('.fb-btn').forEach(b=>b.addEventListener('click',()=>{const msg=$('#feedback-msg');if(msg){msg.textContent=b.dataset.fb||'Feedback received.';msg.classList.remove('hidden');}}));
  // Admin tabs.
  document.querySelectorAll('.admin-tab').forEach(b=>b.addEventListener('click',()=>{document.querySelectorAll('.admin-tab').forEach(x=>{x.classList.remove('bg-primary-container','text-on-primary-container');x.setAttribute('aria-selected','false')});b.classList.add('bg-primary-container','text-on-primary-container');b.setAttribute('aria-selected','true');document.querySelectorAll('#rules-panel,#faqs-panel').forEach(p=>p.classList.add('hidden'));$('#'+b.dataset.tab)?.classList.remove('hidden');}));
})();

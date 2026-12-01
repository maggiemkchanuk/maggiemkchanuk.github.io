(() => {
  const input = document.querySelector('#filter-books, #academic-filter');
  if (!input) return;
  const count = document.querySelector('#book-count, #academic-count');
  const norm = s => String(s || '').normalize('NFD').replace(/\p{M}/gu,'').toLowerCase().replace(/[’'‘]s\b/g,'').replace(/[’'‘]/g,'').replace(/[^\p{L}\p{N}]+/gu,' ').trim();
  const words = s => norm(s).split(' ').filter(Boolean);
  const distance = (a,b) => {
    const d = Array.from({length:a.length+1},(_,i)=>[i]);
    for(let j=0;j<=b.length;j++) d[0][j]=j;
    for(let i=1;i<=a.length;i++) for(let j=1;j<=b.length;j++){
      d[i][j]=Math.min(d[i-1][j]+1,d[i][j-1]+1,d[i-1][j-1]+(a[i-1]===b[j-1]?0:1));
      if(i>1&&j>1&&a[i-1]===b[j-2]&&a[i-2]===b[j-1]) d[i][j]=Math.min(d[i][j],d[i-2][j-2]+1);
    }
    return d[a.length][b.length];
  };
  const all = (q,w) => q.every(t=>w.some(v=>v===t || (t.length>=3&&v.startsWith(t))));
  const fuzzy = (q,w) => q.every(t=>w.some(v=>v===t || (t.length>=4&&Math.abs(v.length-t.length)<=1&&distance(t,v)<=1)));
  const controls = [...document.querySelectorAll('#country-books,#language-books,#award-books')];
  function run(){
    const query=norm(input.value), q=words(query);
    const rows=[...document.querySelectorAll('main > section li.book-row, main > section article[data-category]')];
    const eligible=rows.filter(b=>{
      const country=document.querySelector('#country-books')?.value;
      const language=document.querySelector('#language-books')?.value;
      const award=document.querySelector('#award-books')?.value;
      return (!country||(b.dataset.originCountry||'').split('/').map(s=>s.trim()).includes(country)) &&
        (!language||(b.dataset.language||'English')===language) &&
        (!award||(award==='Carnegie'?/Carnegie|Greenaway/.test(b.dataset.award||''):(b.dataset.award||'').includes(award)));
    });
    const records=eligible.map(b=>{
      const title=norm(b.querySelector('h3')?.textContent);
      const section=b.closest('main > section');
      const creator=words([b.querySelector('.credit')?.textContent,b.querySelector('.academic-copy-slot h3')?.parentElement?.querySelector('p:not(.meta)')?.textContent,section?.matches('.author-study,.illustrator-study,.creator-directory-entry')?section.querySelector('h2')?.textContent:''].join(' '));
      const meta=words(b.querySelector('.edition,.meta')?.textContent);
      const copy=b.querySelector('.book-copy,.academic-copy-slot')||b;
      const desc=words([...copy.querySelectorAll('p')].filter(p=>!p.closest('.affiliate-purchases,.buy-menu')&&!p.matches('.credit,.edition,.meta')).map(p=>p.textContent).join(' ')+' '+(section?.querySelector('h2')?.textContent||''));
      const tw=words(title);
      let score=!q.length?1:title===query?100:all(q,tw)?90:all(q,creator)?80:all(q,[...tw,...creator])?75:all(q,[...tw,...creator,...meta])?60:all(q,[...tw,...creator,...meta,...desc])?40:0;
      return {b,score,tw,creator};
    });
    let best=Math.max(0,...records.map(r=>r.score));
    if(!best&&q.length){for(const r of records)r.score=fuzzy(q,r.tw)?30:fuzzy(q,r.creator)?20:fuzzy(q,[...r.tw,...r.creator])?10:0;best=Math.max(0,...records.map(r=>r.score));}
    const visible=new Set(records.filter(r=>r.score>0&&(!query||r.score===best)).map(r=>r.b));
    for(const b of rows)b.hidden=!visible.has(b);
    for(const section of new Set(rows.map(b=>b.closest('main > section'))))if(section)section.hidden=!rows.some(b=>section.contains(b)&&visible.has(b));
    if(count)count.textContent=visible.size?visible.size+(visible.size===1?' matching book':' matching books'):'No matching books.';
  }
  const clear=document.createElement('button');
  clear.type='button';clear.textContent='×';clear.setAttribute('aria-label','Clear search');
  clear.style.cssText='font:inherit;cursor:pointer;padding:.15em .55em;margin:.25em 0;border:1px solid currentColor;border-radius:.4em;background:transparent;color:inherit';
  input.after(clear);
  clear.addEventListener('click',()=>{input.value='';input.dispatchEvent(new Event('input',{bubbles:true}));input.focus();});
  const refresh=()=>{run();clear.hidden=!input.value;};
  input.addEventListener('input',refresh);
  for(const c of controls)c.addEventListener('input',refresh);
  new MutationObserver(records=>{if(records.some(r=>[...r.addedNodes].some(n=>n.nodeType===1&&(n.matches?.('li.book-row,article[data-category]')||n.querySelector?.('li.book-row,article[data-category]')))))refresh();}).observe(document.querySelector('main'),{childList:true,subtree:true});
  refresh();
})();
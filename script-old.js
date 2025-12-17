const listEl = document.getElementById('list');
const tpl = document.getElementById('item-tpl');
const search = document.getElementById('search');
let current = 'azkar';
let data = {azkar: [], quran: []};

async function load(){
  try{
    const [a,q] = await Promise.all([
      fetch('data/azkar.json').then(r=>r.ok?r.json():[]).catch(()=>[]),
      fetch('data/quran.json').then(r=>r.ok?r.json():[]).catch(()=>[])
    ]);
    data.azkar = a; data.quran = q;
    toggleActive();
    render();
  }catch(e){
    listEl.innerHTML = '<p style="padding:12px">فشل تحميل البيانات.</p>'
  }
}

function render(){
  const items = current==='azkar'?data.azkar:data.quran;
  const q = (search.value||'').trim().toLowerCase();
  listEl.innerHTML = '';
  const filtered = items.filter(it=>{const s=(it.title+it.translation+(it.arabic||'')).toLowerCase(); return !q||s.includes(q)});
  if(filtered.length===0){ listEl.innerHTML = '<p style="padding:12px">لا توجد نتائج.</p>'; return }
  filtered.forEach(it=>{
    const node = tpl.content.cloneNode(true);
    node.querySelector('.title').textContent = it.title || '';
    node.querySelector('.arabic').textContent = it.arabic || '';
    node.querySelector('.translation').textContent = it.translation || it.excerpt || '';
    const copyBtn = node.querySelector('.copy');
    copyBtn.addEventListener('click',()=>{
      const text = (it.arabic?it.arabic+'\n':'') + (it.translation||'');
      navigator.clipboard?.writeText(text).then(()=>{ copyBtn.textContent='تم النسخ'; setTimeout(()=>copyBtn.textContent='نسخ',1200) });
    });
    if(it.link){ const a=document.createElement('a'); a.href=it.link; a.target='_blank'; a.textContent='فتح'; a.style.marginLeft='8px'; node.querySelector('.meta').appendChild(a) }
    listEl.appendChild(node);
  });
}

document.getElementById('tab-azkar').addEventListener('click',()=>{ current='azkar'; toggleActive(); render() });
document.getElementById('tab-quran').addEventListener('click',()=>{ current='quran'; toggleActive(); render() });
search.addEventListener('input', render);
document.getElementById('darkToggle').addEventListener('change', e=>document.body.classList.toggle('dark', e.target.checked));

function toggleActive(){
  document.getElementById('tab-azkar').classList.toggle('active', current==='azkar');
  document.getElementById('tab-quran').classList.toggle('active', current==='quran');
  document.body.classList.toggle('view-quran', current==='quran');
}

load();

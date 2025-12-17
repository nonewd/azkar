const listEl = document.getElementById('list');
const tpl = document.getElementById('item-tpl');
const surahDetailTpl = document.getElementById('surah-detail-tpl');
const search = document.getElementById('search');
let current = 'azkar';
let data = {azkar: [], quran: []};
let surahCache = {};
let surahsData = {};
let currentDetail = null;
let currentSurahNum = null;

// Click header to go home
document.querySelector('header h1').addEventListener('click', ()=>{
  currentDetail = null;
  currentSurahNum = null;
  current = 'azkar';
  search.value = '';
  toggleActive();
  render();
});

async function load(){
  try{
    const [a,q,sdata] = await Promise.all([
      fetch('data/azkar-complete.json').then(r=>r.ok?r.json():[]).catch(()=>[]),
      fetch('data/quran.json').then(r=>r.ok?r.json():[]).catch(()=>[]),
      fetch('data/surahs-sample.json').then(r=>r.ok?r.json():{}).catch(()=>{})
    ]);
    data.azkar = a; data.quran = q; surahsData = sdata;
    console.log('Loaded surahs data:', Object.keys(surahsData));
    toggleActive();
    render();
  }catch(e){
    listEl.innerHTML = '<p style="padding:12px">فشل تحميل البيانات.</p>'
  }
}

async function fetchSurah(number){
  if(surahCache[number]) return surahCache[number];
  try{
    console.log('Fetching surah:', number);
    
    // First: try local data
    if(surahsData[number]){
      console.log('Found in local data');
      surahCache[number] = surahsData[number];
      return surahsData[number];
    }
    
    // Online: Al-Quran Cloud API (reliable, complete, CORS-enabled)
    const res = await fetch(`https://api.alquran.cloud/v1/surah/${number}`);
    if(!res.ok) throw new Error(`HTTP ${res.status}`);
    const json = await res.json();
    const ayahs = json.data?.ayahs?.map(a=>({
      text: a.text,
      numberInSurah: a.numberInSurah
    })) || [];
    console.log(`Loaded ${ayahs.length} verses from Al-Quran Cloud`);
    surahCache[number] = ayahs;
    return ayahs;
  }catch(e){
    console.error('❌ Fetch failed:', e.message);
    return [{text: `⚠️ عذراً، لم يتمكن التطبيق من تحميل السورة ${number}. حاول لاحقاً.`, numberInSurah: 1}];
  }
}

function render(){
  if(currentDetail) return;
  
  const items = current==='azkar'?data.azkar:data.quran;
  const q = (search.value||'').trim().toLowerCase();
  listEl.innerHTML = '';
  
  if(current==='quran'){
    const filtered = items.filter(it=>{
      const s = (it.name+(it.englishName||'')).toLowerCase();
      return !q || s.includes(q);
    });
    if(filtered.length===0){ 
      listEl.innerHTML = '<p style="padding:12px">لا توجد نتائج.</p>'; 
      return;
    }
    filtered.forEach(it=>{
      const node = tpl.content.cloneNode(true);
      const el = node.querySelector('.item');
      el.dataset.surahNumber = it.number;
      node.querySelector('.title').textContent = `${it.number}. ${it.name}`;
      node.querySelector('.arabic').textContent = `(${it.englishName}) - ${it.ayahs} آيات`;
      node.querySelector('.translation').textContent = '';
      const copyBtn = node.querySelector('.copy');
      copyBtn.style.display = 'none';
      el.style.cursor = 'pointer';
      el.addEventListener('click', ()=>showSurah(it.number, it.name));
      listEl.appendChild(node);
    });
  }else{
    const filtered = items.filter(it=>{
      const s=(it.title+it.translation+(it.arabic||'')).toLowerCase();
      return !q||s.includes(q);
    });
    if(filtered.length===0){ 
      listEl.innerHTML = '<p style="padding:12px">لا توجد نتائج.</p>'; 
      return;
    }
    filtered.forEach(it=>{
      const node = tpl.content.cloneNode(true);
      node.querySelector('.title').textContent = it.title || '';
      node.querySelector('.arabic').textContent = it.arabic || '';
      node.querySelector('.translation').textContent = it.translation || '';
      const benefitEl = node.querySelector('.benefit');
      if(benefitEl) benefitEl.textContent = it.benefit ? '📖 ' + it.benefit : '';
      const copyBtn = node.querySelector('.copy');
      copyBtn.addEventListener('click',()=>{
        const text = (it.arabic?it.arabic+'\n':'') + (it.translation||'') + (it.benefit?'\n\n'+it.benefit:'');
        navigator.clipboard?.writeText(text).then(()=>{ 
          copyBtn.textContent='تم النسخ'; 
          setTimeout(()=>copyBtn.textContent='نسخ',1200) 
        });
      });
      listEl.appendChild(node);
    });
  }
}

async function showSurah(number, name){
  currentDetail = number;
  currentSurahNum = number;
  const detail = surahDetailTpl.content.cloneNode(true);
  detail.querySelector('.surah-title').textContent = `${number}. سورة ${name}`;
  detail.querySelector('.surah-info').textContent = 'جاري تحميل الآيات...';
  
  listEl.innerHTML = '';
  listEl.appendChild(detail);
  
  const ayahs = await fetchSurah(number);
  const contentEl = document.querySelector('.surah-content');
  
  if(!ayahs || ayahs.length===0){
    contentEl.innerHTML = '<p>فشل تحميل السورة.</p>';
    setupNavigation();
    return;
  }
  
  document.querySelector('.surah-info').textContent = `عدد الآيات: ${ayahs.length}`;
  contentEl.classList.remove('loading');
  contentEl.innerHTML = ayahs.map(a=>`<span class="ayah"><span class="ayah-text">${a.text}</span><span class="ayah-num">﴿${a.numberInSurah}﴾</span></span>`).join(' ');
  
  setupNavigation();
}

function setupNavigation(){
  const prevBtn = document.querySelector('.prev-btn');
  const nextBtn = document.querySelector('.next-btn');
  const backBtn = document.querySelector('.back-btn');
  
  prevBtn.disabled = currentSurahNum <= 1;
  nextBtn.disabled = currentSurahNum >= 114;
  
  prevBtn.addEventListener('click', ()=>{
    if(currentSurahNum > 1) showSurah(currentSurahNum - 1, data.quran[currentSurahNum - 2]?.name);
  });
  
  nextBtn.addEventListener('click', ()=>{
    if(currentSurahNum < 114) showSurah(currentSurahNum + 1, data.quran[currentSurahNum]?.name);
  });
  
  backBtn.addEventListener('click', ()=>{
    currentDetail = null;
    currentSurahNum = null;
    render();
  });
  
  // Copy full surah
  const copySurahBtn = document.querySelector('.copy-surah-btn');
  copySurahBtn.addEventListener('click', ()=>{
    const ayahTexts = Array.from(document.querySelectorAll('.ayah-text')).map(el => el.textContent);
    const fullText = ayahTexts.join(' ');
    navigator.clipboard.writeText(fullText).then(()=>{
      copySurahBtn.textContent = '✅ تم النسخ';
      setTimeout(() => copySurahBtn.textContent = '📋 نسخ السورة', 2000);
    });
  });
  
  // Favorites
  const favBtn = document.querySelector('.fav-btn');
  const surahObj = data.quran.find(s=>s.number === currentSurahNum) || {};
  const surahName = surahObj.name || '';
  if(favBtn){
    if(isFavorite(currentSurahNum)) {
      favBtn.textContent = '❤️ مضافة';
    } else {
      favBtn.textContent = '🤍 المفضلة';
    }
    favBtn.addEventListener('click', ()=>{
      if(isFavorite(currentSurahNum)) {
        removeFavorite(currentSurahNum);
        favBtn.textContent = '🤍 المفضلة';
      } else {
        saveFavorite(currentSurahNum);
        favBtn.textContent = '❤️ مضافة';
      }
    });
  }

  // Share
  const shareBtn = document.querySelector('.share-btn');
  if(shareBtn){
    shareBtn.addEventListener('click', ()=>{
      const url = location.origin + location.pathname + `?surah=${currentSurahNum}`;
      const text = `اقرأ سورة ${surahName} على موقع الأذكار والقرآن\n${url}`;
      if(navigator.share) {
        navigator.share({title: 'أذكار القرآن', text: text, url: url}).catch(e=>console.error(e));
      } else {
        navigator.clipboard.writeText(text).then(() => {
          shareBtn.textContent = '✅ تم النسخ';
          setTimeout(() => shareBtn.textContent = '📤 مشاركة', 2000);
        });
      }
    });
  }
}

document.getElementById('tab-azkar').addEventListener('click',()=>{ 
  if(currentDetail) return;
  current='azkar'; 
  toggleActive(); 
  render() 
});
document.getElementById('tab-quran').addEventListener('click',()=>{ 
  if(currentDetail) return;
  current='quran'; 
  toggleActive(); 
  render() 
});
search.addEventListener('input', ()=>{ if(!currentDetail) render() });
document.getElementById('darkToggle').addEventListener('change', e=>document.body.classList.toggle('dark', e.target.checked));

function toggleActive(){
  document.getElementById('tab-azkar').classList.toggle('active', current==='azkar');
  document.getElementById('tab-quran').classList.toggle('active', current==='quran');
  document.body.classList.toggle('view-quran', current==='quran');
}

// Favorites system
function getFavorites(){
  return JSON.parse(localStorage.getItem('favorites') || '[]');
}

function saveFavorite(surahNum){
  let favs = getFavorites();
  if(!favs.includes(surahNum)) favs.push(surahNum);
  localStorage.setItem('favorites', JSON.stringify(favs));
}

function removeFavorite(surahNum){
  let favs = getFavorites();
  favs = favs.filter(n => n !== surahNum);
  localStorage.setItem('favorites', JSON.stringify(favs));
}

function isFavorite(surahNum){
  return getFavorites().includes(surahNum);
}

// Verse of the day
document.getElementById('verse-of-day').addEventListener('click', async ()=>{
  const randomSurah = Math.floor(Math.random() * 114) + 1;
  const randomAyah = Math.floor(Math.random() * 100) + 1;
  try {
    const res = await fetch(`https://api.alquran.cloud/v1/ayah/${randomSurah}:${randomAyah}`);
    const json = await res.json();
    if(json.data){
      const card = document.getElementById('verse-card');
      card.innerHTML = `
        <button class="v-close" onclick="document.getElementById('verse-card').style.display='none'">✖</button>
        <div class=\"v-title\">آية اليوم — ${json.data.surah.name} : ${json.data.numberInSurah}</div>
        <div class=\"v-text\">${json.data.text}</div>
        <div class=\"v-meta\">${json.data.surah.englishName || ''}</div>
      `;
      card.style.display = 'block';
      card.scrollIntoView({behavior:'smooth'});
    }
  } catch(e){
    console.error('خطأ في تحميل الآية', e);
  }
});

load();

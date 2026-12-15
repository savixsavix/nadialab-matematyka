(() => {
  const panel = $('#english');
  const shuffle = values => {
    const a = [...values];
    for(let i=a.length-1;i>0;i--){
      const j = Math.floor(Math.random()*(i+1));
      [a[i],a[j]]=[a[j],a[i]];
    }
    return a;
  };
  const clean = s => s.trim().toLowerCase();
  const polish = s => clean(s).normalize('NFD').replace(/[\u0300-\u036f]/g,'').replaceAll('ł','l').replace(/\s+/g,' ').replace(/[.!?]$/,'');
  const dragon = pose => '<div role="img" aria-label="Iskierka" class="dragon '+pose+'"></div>';
  const bar = percent => '<div class="bar"><i style="width:'+percent+'%"></i></div>';
  const modes = {
    list:['Słowniczek','Wymowa i znaczenie'], flash:['Fiszki','Odwróć kartę'],
    quiz:['Quiz','Wybierz 1 z 4'], type:['Tłumaczenia','Wpisz odpowiedź'],
    spell:['Pisownia','Posłuchaj i zapisz po angielsku'], review:['Powtórki','Trudniejsze słowa'],
    exam:['Próbny sprawdzian','']
  };
  function addSubject(name,detail,open){
    const button=document.createElement('button');
    button.className='subject';
    button.innerHTML='<strong>'+name+'</strong><small></small>';
    button.onclick=open;
    $('#subjects').append(button);
    return () => button.querySelector('small').textContent=detail();
  }
  window.subjectUI = {shuffle, dragon, bar, addSubject};
  function vocabulary(unit){
    const words=unit.lessons.flatMap(l=>l.words);
    const key='nadialab-english-'+unit.id+'-v1';
    let data={}, warning='', lesson=-1, target=0, round;
    try { data=JSON.parse(localStorage.getItem(key)) || {}; } catch {}
    data.progress ||= {};
    function saveProgress(){
      try {localStorage.setItem(key,JSON.stringify(data));}
      catch {warning='Brak miejsca na zapis. Wynik zostanie tylko na tej stronie.';}
      refresh();
    }
    const progress=w=>data.progress[w[0]] || {run:0,errors:0};
    const learned=()=>words.filter(w=>progress(w).run>=2).length;
    const percent=()=>Math.round(100*learned()/words.length);
    chapters.push({title:unit.title,percent,menu});
    const refresh=refreshEnglish;
    refresh();
    const player = new Audio();
    let active;
    function clearPlaying(){
      active?.classList.remove('playing');
      active=null;
    }
    function stopAudio(){
      player.pause();
      clearPlaying();
      window.speechSynthesis?.cancel();
    }
    player.onended=clearPlaying;
    window.addEventListener('pagehide',stopAudio);
    panel.addEventListener('viewleave',stopAudio);
    panel.addEventListener('click',event=>{
      const button=event.target.closest('[data-say],[data-uk]');
      if(!button || !panel.contains(button)) return;
      stopAudio();
      $('#voice-note').textContent='';
      if(button.hasAttribute('data-say')) return speak(words[button.dataset.say]);
      const clip=window.technologyUK?.[words[button.dataset.uk][0]];
      const fail=()=>{
        clearPlaying();
        $('#voice-note').textContent='Nie udało się odtworzyć nagrania. Spróbuj pierwszego głośnika.';
        $('#voice-note').scrollIntoView?.({block:'nearest'});
      };
      if(!clip) return fail();
      active=button;
      button.classList.add('playing');
      player.src='data:audio/mpeg;base64,'+clip;
      player.play().catch(e=>{if(e.name!=='AbortError' && active===button) fail();});
    });
    function screen(html,back){
      stopAudio();
      showView('english');
      panel.innerHTML=`<div class="row"><button id="en-back">← ${back?'Angielski':'Start'}</button>
        <strong class="progress">${unit.title}</strong></div>${html}
        <p role="status" class="tip" id="voice-note"></p><p class="tip">${warning}</p>`;
      panel.scrollTop=0;
      $('#en-back').onclick=back || englishMenu;
      if(!back) $('#en-back').textContent='← Angielski';

    }
    function speak(w){
        const synth=window.speechSynthesis;
        const fail=()=>$('#voice-note').textContent='Wymowa niedostępna. Sprawdź angielski głos w ustawieniach urządzenia.';
        if(!synth || !window.SpeechSynthesisUtterance) return fail();
        synth.cancel();
        const msg=new SpeechSynthesisUtterance(w[0]);
        msg.lang='en-GB'; msg.rate=.85;
        msg.onerror=e=>{if(!['canceled','interrupted'].includes(e.error)) fail();};
        synth.speak(msg);
    }
    const audio=(w,short=false)=>`<div class="voice-pair">
      <button type="button" aria-label="Posłuchaj wymowy urządzenia" data-say="${words.indexOf(w)}">🔊${short?'':' Posłuchaj'}</button>
      ${window.technologyUK?.[w[0]]?`<button type="button" aria-label="Posłuchaj brytyjskiej wymowy" data-uk="${words.indexOf(w)}">🇬🇧 🔊${short?'':' UK'}</button>`:''}
    </div>`;
    const pool=()=>lesson<0?words:unit.lessons[lesson].words;
    function menu(){
      const tile=m=>`<button data-mode="${m}" class="${m==='exam'?'go wide':''}">${modes[m][0]}<small>${m==='exam'?' · '+words.length+' słowa':modes[m][1]}</small></button>`;
      screen(`${dragon('welcome')}<div class="row"><strong>Opanowane · ${learned()}/${words.length}</strong><b>${percent()}%</b></div>
        ${bar(percent())}<div class="muted">Dwie dobre odpowiedzi z rzędu na dane słówko i masz gwiazdkę!</div>
        <label><select aria-label="Lekcja" id="lesson"><option value="-1">Wszystkie słówka</option>
        ${unit.lessons.map((l,i)=>`<option value="${i}">${l.title} (${l.words.length})</option>`).join('')}</select></label>
        <select aria-label="Kierunek" id="direction"><option value="0">Polski → angielski</option><option value="1">Angielski → polski</option></select>
        <div class="tiles">${Object.keys(modes).filter(m=>m!=='exam').map(tile).join('')}</div>
        ${tile('exam')}<p class="tip">${data.last==null?'Sprawdzian zawsze obejmuje cały dział.':'Ostatni sprawdzian '+data.last+'/'+words.length+' · rekord '+data.best+'/'+words.length}</p>`);
      $('#lesson').value=lesson;
      $('#lesson').onchange=e=>lesson=Number(e.target.value);
      $('#direction').value=target;
      $('#direction').onchange=e=>target=Number(e.target.value);
      panel.querySelectorAll('[data-mode]').forEach(b=>b.onclick=()=>begin(b.dataset.mode));
    }
    const entries=list=>list.map(w=>`<div class="row entry"><div><strong>${progress(w).run>=2?'⭐ ':''}${w[1-target]}</strong><p class="muted">${w[target]}</p></div>${audio(w,true)}</div>`).join('');
    function begin(mode){
      if(mode==='list'){
        screen('<h1>Słowniczek</h1><p class="muted">🔊 Głos urządzenia · 🇬🇧 🔊 Wymowa brytyjska</p>'+unit.lessons.filter((_,i)=>lesson<0||lesson===i).map(l=>'<h2>'+l.title+'</h2>'+entries(l.words)).join(''),menu);
        return;
      }
      let queue=shuffle(mode==='exam'?words:pool());
      if(mode==='review'){
        // Draw without replacement, prioritizing recent mistakes and unseen terms.
        const priority=w=>Math.random()*(progress(w).run>=2?1:progress(w).errors?12:5);
        queue=queue.map(w=>[priority(w),w]).sort((a,b)=>b[0]-a[0]).slice(0,8).map(pair=>pair[1]);
      }
      round={mode,queue,index:0,misses:[],to:mode==='spell'?0:target};
      ask();
    }
    function ask(){
      const {mode,queue,index,to}=round;
      const w=queue[index], spell=mode==='spell';
      const head=`<h2>${modes[mode][0]}</h2><div class="row progress"><span>Pytanie ${index+1} z ${queue.length}</span><span>✓ ${index-round.misses.length}</span></div>${bar(index/queue.length*100)}`;
      const prompt=`<div class="question">${w[1-to]}</div>`;
      let controls;
      if(mode==='flash') controls='<button id="flip">Odwróć kartę</button>';
      else if(mode==='quiz'){
        const choices=shuffle([w,...shuffle(pool().filter(x=>x!==w)).slice(0,3)]);
        controls=choices.map(x=>'<button class="option">'+x[to]+'</button>').join('');
      } else {
        const label=to?'Wpisz po polsku':'Wpisz po angielsku';
        controls=`<form><input aria-label="${label}" placeholder="${label}" autocomplete="off" autocapitalize="none" autocorrect="off" spellcheck="false" required><button class="go">Sprawdź</button></form>
        <button id="skip">Nie pamiętam</button>`;
      }
      screen(head+`<div class="card">${dragon('think')}${prompt}${to||spell?audio(w):''}
        ${spell?'<p class="progress">'+w[0].replace(/[^ ]/g,'＿').replaceAll(' ',' / ')+'</p>':''}
        <div class="answers" id="actions">${controls}</div></div>`,menu);
      if(mode==='flash') $('#flip').onclick=()=>{
        $('#actions').innerHTML=`<h2>${w[to]}</h2><div class="row"><button id="again">Powtórzę</button><button class="go" id="know">Umiem!</button></div>`;
        if(!to) $('#actions').insertAdjacentHTML('afterbegin',audio(w));
        $('#again').onclick=()=>grade(false);
        $('#know').onclick=()=>grade(true);
      };
      else if(mode==='quiz') panel.querySelectorAll('.option').forEach(b=>b.onclick=()=>grade(b.textContent===w[to],b.textContent));
      else {
        panel.querySelector('form').onsubmit=e=>{
          e.preventDefault();
          const value=panel.querySelector('input').value.trim();
          if(value) grade(to?w.slice(1).some(a=>polish(a)===polish(value)):clean(value)===clean(w[0]),value);
        };
        $('#skip').onclick=()=>grade(false);
      }
      function grade(ok,given){
        const stat=progress(w);
        stat.run=ok?Math.min(2,stat.run+1):0;
        stat.errors=ok?Math.max(0,stat.errors-1):stat.errors+1;
        data.progress[w[0]]=stat;
        if(!ok){
          round.misses.push(w);
          if(mode==='review'&&queue.length<12) queue.splice(index+3,0,w);
        }
        const last=index===queue.length-1;
        if(last&&mode==='exam'){
          data.last=queue.length-round.misses.length;
          data.best=Math.max(data.best||0,data.last);
        }
        saveProgress();
        screen(`<div class="card ${ok?'good':'retry'}" role="status">${dragon(ok?'celebrate':'kind')}
          <h2>${ok?(stat.run===2?'Świetnie, Nadia! ⭐':'Brawo, Nadia!'):'Powtórzmy razem!'}</h2>
          <p id="given"></p><strong>${w[1-to]}</strong><div class="question">${w[to]}</div>${audio(w)}
          </div><button id="advance" class="go wide">${last?'Zobacz wynik':'Dalej →'}</button>`,menu);
        if(!ok&&given) $('#given').textContent='Twoja odpowiedź · '+given;
        $('#advance').onclick=()=>{round.index++;last?finish():ask();};
      }
    }
    function finish(){
      const {queue,misses,mode}=round;
      const score=queue.length-misses.length;
      screen(`<div class="card">${dragon('celebrate')}<h1>${score} / ${queue.length} · ${Math.round(score/queue.length*100)}%</h1>
        <p>${misses.length?'Dobra robota! Wiesz już, co poćwiczyć.':'Bez błędu! Iskierka bije brawo!'}</p>
        <p>Opanowane · ${percent()}%</p><button class="go" id="repeat">Jeszcze raz</button></div>
        ${misses.length?'<h2>Do powtórki</h2>'+entries([...new Set(misses)]):''}`,menu);
      $('#repeat').onclick=()=>begin(mode);
    }
  }
  // Semester 1, test 2. Each row follows the school handout.
  const verbs = [
    ['eat','ate','eaten','jeść'],
    ['fall','fell','fallen','upadać, spadać'],
    ['feel','felt','felt','czuć'],
    ['fight','fought','fought','walczyć'],
    ['find','found','found','znajdować'],
    ['fly','flew','flown','latać'],
    ['forbid','forbade','forbidden','zabraniać'],
    ['forget','forgot','forgotten','zapomnieć'],
    ['forgive','forgave','forgiven','wybaczać'],
    ['freeze','froze','frozen','zamrażać, marznąć'],
    ['get','got','got','dostawać'],
    ['give','gave','given','dawać'],
    ['go','went','gone','iść, jechać'],
    ['grow','grew','grown','rosnąć, hodować'],
    ['hang','hung','hung','wisieć, wieszać'],
    ['have','had','had','mieć'],
    ['hear','heard','heard','słyszeć'],
    ['hide','hid','hidden','chować, ukrywać'],
    ['hit','hit','hit','uderzać, trafiać'],
    ['hold','held','held','trzymać, odbywać (spotkanie)'],
    ['hurt','hurt','hurt','ranić, krzywdzić'],
    ['keep','kept','kept','trzymać, zachowywać'],
    ['know','knew','known','wiedzieć, znać'],
    ['lay','laid','laid','kłaść'],
    ['lead','led','led','prowadzić, pokazywać drogę']
  ];
  const title='Semestr 1 · Kartkówka 2';
  const formNames=['I · Forma podstawowa','II · Past Simple','III · Past Participle'];
  const verbKey='nadialab-english-s1-k2-v1';
  let record={}, note='', scope=0, direction=0;
  try {record=JSON.parse(localStorage.getItem(verbKey))||{};} catch {}
  record.words ||= {};
  const level=v=>record.words[v[0]]||0;
  const mastered=()=>verbs.filter(v=>level(v)>=2).length;
  const saveVerbs=()=>{
    try {localStorage.setItem(verbKey,JSON.stringify(record));}
    catch {note='Postępy są dostępne tylko do zamknięcia strony.';}
  };
  const chapters=[];
  const percentVerbs=()=>mastered()*4;
  function page(contents,back,label='Kartkówka 2'){
    window.speechSynthesis?.cancel();
    showView('english');
    panel.innerHTML=`<div class="row"><button id="vb-back">← ${label}</button><strong class="progress">Angielski</strong></div>
      ${contents}<p class="tip" role="status">${note}</p>`;
    panel.scrollTop=0;
    $('#vb-back').onclick=back;
  }
  function englishMenu(){
    page(`${dragon('welcome')}<h1>Angielski</h1>
      <button class="subject go" id="vb-open"><strong>${title}</strong>
        <small style="color:white">Czasowniki nieregularne · ${mastered()}/25 · ${percentVerbs()}%</small></button>
      ${chapters.map((c,i)=>`<button class="subject" data-chapter="${i}"><strong>${c.title}</strong><small>Opanowane · ${c.percent()}%</small></button>`).join('')}`,
      ()=>showView('home'),'Start');
    $('#vb-open').onclick=verbMenu;
    panel.querySelectorAll('[data-chapter]').forEach(b=>b.onclick=chapters[b.dataset.chapter].menu);
  }
  const groups=[verbs,verbs.slice(0,8),verbs.slice(8,16),verbs.slice(16)];
  const modesV={
    table:['Tabela','Znaczenia i wymowa'], cards:['Fiszki','Odwróć kartę'],
    quiz:['Quiz','Uzupełnij lukę'], write:['Trzy formy','Wpisz z pamięci'],
    repeat:['Powtórki','Najpierw trudniejsze'], test:['Próbna kartkówka','25 czasowników · 75 form']
  };
  function verbMenu(){
    const tile=k=>`<button data-verb-mode="${k}" class="${k==='test'?'wide go':''}">${modesV[k][0]}<small style="display:block;margin-top:3px">${modesV[k][1]}</small></button>`;
    page(`<h1>${title}</h1><p class="muted">Czasowniki nieregularne</p>${dragon('welcome')}
      <div class="row"><strong>Opanowane · ${mastered()}/25</strong><b>${percentVerbs()}%</b></div>
      ${bar(percentVerbs())}<div class="muted">Wpisz trzy formy bez błędu dwa razy z rzędu, żeby zdobyć gwiazdkę.</div>
      <select id="vb-group" aria-label="Zakres ćwiczeń">${groups.map((g,i)=>`<option value="${i}">${i?g[0][0]+' – '+g.at(-1)[0]:'Wszystkie czasowniki'} (${g.length})</option>`).join('')}</select>
      <div class="tiles">${['table','cards','quiz','write'].map(tile).join('')}</div>
      <div class="answers">${tile('repeat')}${tile('test')}</div>
      ${record.last!=null?`<p class="tip">Ostatnio ${record.last}/75 · rekord ${record.best}/75</p>`:''}`,englishMenu,'Angielski');
    $('#vb-group').value=scope;
    $('#vb-group').onchange=e=>scope=+e.target.value;
    panel.querySelectorAll('[data-verb-mode]').forEach(b=>b.onclick=()=>study(b.dataset.verbMode));
  }
  const forms=v=>v.slice(0,3).join(' · ');
  const soundRow=v=>`<div class="entry"><div class="row"><strong lang="en-GB">${forms(v)}</strong>
    <div class="voice-pair"><button data-read="${v[0]}" aria-label="Posłuchaj trzech form ${v[0]}">🔊</button>
    <button data-read="${v[0]}" data-slow aria-label="Posłuchaj wolniej po brytyjsku ${v[0]}">🇬🇧 🔊</button></div></div>
    <p class="muted">${v[3]}${level(v)>=2?' ⭐':''}</p></div>`;
  panel.addEventListener('click',event=>{
    const b=event.target.closest('[data-read]');
    if(!b)return;
    const v=verbs.find(row=>row[0]===b.dataset.read);
    const synth=window.speechSynthesis;
    const fail=()=>{if(b.isConnected)b.closest('.entry').querySelector('p').textContent=v[3]+' · Wymowa niedostępna na tym urządzeniu.';};
    if(!synth||!window.SpeechSynthesisUtterance)return fail();
    synth.cancel();
    const slow=b.hasAttribute('data-slow');
    const msg=new SpeechSynthesisUtterance(v.slice(0,3).map(word=>word==='lead'?'leed':word).join(slow?'. ':', '));
    msg.lang=slow?'en-GB':'en-US';
    const voice=synth.getVoices().find(x=>x.lang.replace('_','-')===msg.lang);
    if(voice)msg.voice=voice;
    msg.rate=slow ? 0.72 : 0.92;
    msg.onerror=e=>{if(!['interrupted','canceled'].includes(e.error))fail();};
    synth.speak(msg);
  });
  function study(mode,custom){
    const pool=mode==='test'?verbs:groups[scope];
    if(mode==='table'){
      page(`<h1>Trzy formy</h1><p class="muted">Forma podstawowa · Past Simple · Past Participle</p>
        <p class="tip">🔊 Zwykłe tempo · 🇬🇧 🔊 Wolniej po brytyjsku</p>${pool.map(soundRow).join('')}`,verbMenu);
      return;
    }
    let queue=shuffle(custom||pool);
    if(mode==='repeat'&&!custom)queue=queue.sort((a,b)=>level(a)-level(b)).slice(0,8);
    let i=0, score=0, errors=[];
    const writing=!['quiz','cards'].includes(mode);
    const total=queue.length*(writing?3:1);
    function ask(){
      const v=queue[i];
      const head=`<div class="row"><h2>${modesV[mode][0]}</h2><strong>${i+1} / ${queue.length}</strong></div>${bar(i/queue.length*100)}`;
      const card=html=>page(head+`<div class="card">${dragon('think')}${html}</div>`,verbMenu);
      if(mode==='cards'){
        card(`<button id="vb-dir">${direction?'Angielski → polski':'Polski → angielski'} ⇄</button>
          <div class="question">${direction?forms(v):v[3]}</div><button id="vb-flip" class="go">Odwróć kartę</button>`);
        $('#vb-dir').onclick=()=>{direction=1-direction;ask();};
        $('#vb-flip').onclick=()=>{
          card(`${soundRow(v)}<div class="row"><button id="vb-no">Powtórzę</button><button class="go" id="vb-yes">Umiem!</button></div>`);
          $('#vb-no').onclick=()=>grade(0);
          $('#vb-yes').onclick=()=>grade(1);
        };
      }else if(mode==='quiz'){
        const slot=Math.floor(Math.random()*3);
        const choices=shuffle([v[slot],...shuffle([...new Set(pool.map(x=>x[slot]))].filter(x=>x!==v[slot])).slice(0,3)]);
        card(`<p class="progress">${formNames[slot]}</p><h2>${v[3]}</h2>
          <p>${v.slice(0,3).map((w,j)=>j===slot?'___':w).join(' · ')}</p>
          <div class="tiles">${choices.map(w=>`<button data-pick>${w}</button>`).join('')}</div>`);
        panel.querySelectorAll('[data-pick]').forEach(b=>b.onclick=()=>grade(Number(b.textContent===v[slot])));
      }else{
        card(`<h2>${v[3]}</h2><form autocomplete="off">${formNames.map((name,j)=>`<label class="progress">${name}
          <input aria-label="${name}" autocapitalize="none" autocorrect="off" spellcheck="false" enterkeyhint="${j===2?'done':'next'}"></label>`).join('')}
          <button class="go">Sprawdź</button></form><button style="margin-top:8px" id="vb-skip">Nie pamiętam</button>`);
        const inputs=[...panel.querySelectorAll('input')];
        inputs.slice(0,2).forEach((el,j)=>el.onkeydown=e=>{if(e.key==='Enter'){e.preventDefault();inputs[j+1].focus();}});
        panel.querySelector('form').onsubmit=e=>{
          e.preventDefault();
          const typed=inputs.map(el=>clean(el.value));
          grade(typed.filter((w,j)=>w===v[j]).length,typed);
        };
        $('#vb-skip').onclick=()=>grade(0,['','','']);
      }
      function grade(points,typed){
        const ok=points===(writing?3:1);
        score+=points;
        if(!ok)errors.push(v);
        if(!ok||writing)record.words[v[0]]=ok?Math.min(2,Math.max(0,level(v))+1):-1;
        const last=i===queue.length-1;
        if(mode==='test'&&last){record.last=score;record.best=Math.max(score,record.best||0);}
        saveVerbs();
        page(head+`<div class="card ${ok?'good':'retry'}" role="status">${dragon(ok?'celebrate':'kind')}
          <h2>${ok?'Brawo, Nadia!':'Jeszcze raz razem!'}</h2>${writing?'<strong>'+points+' / 3</strong>':''}
          ${soundRow(v)}<div id="vb-check"></div></div><button class="go wide" id="vb-next">${last?'Zobacz wynik':'Dalej →'}</button>`,verbMenu);
        typed?.forEach((w,j)=>{
          if(w===v[j])return;
          const line=document.createElement('p');
          line.style.overflowWrap='anywhere';
          line.textContent=formNames[j]+' · '+(w||'—')+' → '+v[j];
          $('#vb-check').append(line);
        });
        $('#vb-next').onclick=()=>{i++;if(!last)ask();else summary();};
      }
    }
    function summary(){
      page(`<div class="card">${dragon('celebrate')}<h1>${score} / ${total} · ${Math.round(score*100/total)}%</h1>
        <p>${errors.length?'Wróćmy do trudniejszych słów.':'Bez błędu, Nadia!'}</p>
        <button id="vb-retry" class="go">${errors.length?'Powtórz błędy ('+errors.length+')':'Jeszcze raz'}</button></div>
        ${errors.map(soundRow).join('')}`,verbMenu);
      $('#vb-retry').onclick=()=>errors.length?study('repeat',errors):study(mode,custom);
    }
    ask();
  }
  const refreshEnglish=addSubject('Angielski',()=> 'Czasowniki · Technology',englishMenu);
  window.englishUnits.forEach(vocabulary);
  if(location.hash==='#semestr-1-kartkowka-2')verbMenu();
})();


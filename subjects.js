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
    const refresh=addSubject('Angielski',()=>unit.title+' · '+percent()+'%',menu);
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
      $('#en-back').onclick=back || (()=>showView('home'));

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
  window.englishUnits.forEach(vocabulary);
})();

(() => {
  const panel = $('#polish');
  const {shuffle, dragon, bar, addSubject} = window.subjectUI;
  const modes = {
    theory:['Teoria', 'Zasady i przykłady'],
    flash:['Fiszki', '10 części mowy'],
    quiz:['Quiz', 'Rozpoznaj i sklasyfikuj'],
    grammar:['Odmiana', 'Ćwicz formy wyrazów'],
    sentences:['Zdania', 'Rozpoznaj i układaj'],
    review:['Powtórki', 'Błędy i podpowiedzi'],
    exam:['Próbny sprawdzian', '20 zadań z całego działu']
  };
  const button = (label, id, classes = '') => `<button id="${id}" class="${classes}">${label}</button>`;
  const normalize = s => s.normalize('NFC').trim().toLocaleLowerCase('pl').replace(/\s+/g,' ').replace(/[.!?]$/,'');
  const unitLinks = window.polishUnits.map(unit => {
    const all = Object.values(unit.exercises).flat();
    const key = `nadialab-polish-${unit.id}-v1`;
    let saved;
    let warning = '';
    try { saved = JSON.parse(localStorage.getItem(key)); } catch {}
    const knownIds = new Set(all.map(task => task.id));
    const validIds = ids => Array.isArray(ids) ? ids.filter(id => knownIds.has(id)) : [];
    const mastered = new Set(validIds(saved?.mastered));
    const review = new Set(validIds(saved?.review));
    let exam = saved?.exam;
    const percent = () => Math.round(100 * mastered.size / all.length);

    function save() {
      try {
        localStorage.setItem(key, JSON.stringify({mastered:[...mastered], review:[...review], exam}));
      } catch {
        warning = 'Zapis jest niedostępny. Postęp zostanie zachowany tylko do zamknięcia strony.';
        panel.querySelector('#pl-warning').textContent = warning;
      }
      refreshSubject();
    }

    function screen(html, back, label) {
      showView('polish');
      panel.innerHTML = `<div class="row"><button id="pl-back">← ${label}</button></div>${html}
        <p class="tip" id="pl-warning" role="status">${warning}</p>`;
      panel.querySelector('#pl-back').onclick = back;
      panel.scrollTop = 0;
      const heading = panel.querySelector('h1');
      heading.tabIndex = -1;
      heading.focus({preventScroll:true});
    }

    function menu() {
      const tiles = Object.entries(modes).filter(([mode]) => mode !== 'exam')
        .map(([mode, [label, detail]]) => `<button data-pl-mode="${mode}">${label}<small>${mode === 'review' && review.size ? review.size + ' do powtórki' : detail}</small></button>`).join('');
      const singleUnit = unitLinks.length === 1;
      screen(`<h1>${unit.title}</h1>${dragon('welcome')}
        <div class="row"><strong>Utrwalone zadania · ${mastered.size}/${all.length}</strong><b>${percent()}%</b></div>
        ${bar(percent())}<div class="tiles">${tiles}</div>
        <button data-pl-mode="exam" class="go wide">${modes.exam[0]} · 20 zadań</button>
        ${exam ? `<p class="tip">Ostatni wynik ${exam.last}/20 · najlepszy ${exam.best}/20</p>` : ''}`, singleUnit ? () => showView('home') : openSubject, singleUnit ? 'Start' : 'Język polski');
      panel.querySelectorAll('[data-pl-mode]').forEach(control => {
        control.onclick = () => {
          const mode = control.dataset.plMode;
          if (mode === 'theory') return theory();
          if (mode === 'flash') return flash();
          if (mode === 'review') return reviewMenu();
          begin(mode);
        };
      });
    }

    const details = (title, text) => `<details class="review"><summary>${title}</summary>${text}</details>`;
    const partText = ([name, group, definition, questions, example, note]) =>
      `<p class="progress">${group}</p><p>${definition}</p><p><strong>Pytania</strong> · ${questions}</p>
        <p><strong>Przykłady</strong> · ${example}</p><p>${note}</p>`;
    function theory() {
      const [intro, ...guides] = unit.theory;
      screen(`<h1>Teoria</h1>${details(...intro)}
        <h2>Części mowy</h2>${unit.parts.map(part => details(part[0], partText(part))).join('')}
        <h2>Odmiana i zdania</h2>${guides.map(([title, text]) => details(title, `<p>${text}</p>`)).join('')}`, menu, unit.title);
      panel.querySelector('details').open = true;
    }

    function flash() {
      const cards = shuffle(unit.parts);
      draw(0);
      function draw(index) {
        const card = cards[index];
        screen(`<h1>Fiszki</h1><p class="progress">Karta ${index + 1} z ${cards.length}</p>
          ${bar((index + 1) / cards.length * 100)}<div class="card">${dragon('think')}
          <h2>${card[0]}</h2>${button('Odsłoń definicję', 'pl-flip', 'go')}<div id="pl-flash-definition" hidden>${partText(card)}</div></div>
          <div class="row flash-controls">${button('← Wstecz', 'pl-previous')}
          ${button(index === cards.length - 1 ? 'Zakończ' : 'Dalej →', 'pl-next', 'go')}</div>`, menu, unit.title);
        const flip = panel.querySelector('#pl-flip');
        const definition = panel.querySelector('#pl-flash-definition');
        flip.setAttribute('aria-controls', definition.id);
        flip.setAttribute('aria-expanded', 'false');
        flip.onclick = () => {
          definition.hidden = !definition.hidden;
          flip.textContent = definition.hidden ? 'Odsłoń definicję' : 'Zakryj definicję';
          flip.setAttribute('aria-expanded', String(!definition.hidden));
        };
        const previous = panel.querySelector('#pl-previous');
        previous.disabled = !index;
        previous.onclick = () => draw(index - 1);
        panel.querySelector('#pl-next').onclick = () => index + 1 === cards.length ? menu() : draw(index + 1);
      }
    }

    function reviewMenu() {
      screen(`<h1>Powtórki</h1><div class="card">${dragon('welcome')}
        <p>${review.size ? `Liczba zadań do powtórki: ${review.size}. Dobra odpowiedź bez podpowiedzi usuwa zadanie z tej listy.`
          : 'Nie ma teraz zadań do powtórki. Pojawią się tu po błędnej odpowiedzi lub użyciu podpowiedzi Iskierki.'}</p>
        ${review.size ? button('Ćwicz powtórki · ' + Math.min(review.size, 8), 'pl-review', 'go') : ''}</div>`, menu, unit.title);
      if (review.size) panel.querySelector('#pl-review').onclick = () => begin('review');
    }

    function begin(mode) {
      const isExam = mode === 'exam';
      const back = mode === 'review' ? reviewMenu : menu;
      let queue;
      if (isExam) queue = shuffle(unit.exam.map(group => shuffle(group)[0]));
      else if (mode === 'review') queue = shuffle(all.filter(task => review.has(task.id))).slice(0, 8);
      else {
        const pool = shuffle(unit.exercises[mode]);
        queue = [...pool.filter(task => !mastered.has(task.id)), ...pool.filter(task => mastered.has(task.id))].slice(0, 10);
      }
      const checked = [];
      const next = index => index === queue.length ? finish() : ask(index);
      next(0);

      function ask(index) {
        const task = queue[index];
        const stamp = `<div class="row progress"><span>Zadanie ${index + 1} z ${queue.length}</span></div>`;
        screen(`<h1>${modes[mode][0]}</h1>${stamp}${bar(index / queue.length * 100)}
          <div class="card"><div class="question" id="pl-question">${task.prompt}</div>
          <div id="pl-dragon">${dragon('think')}</div><div class="answers" id="pl-actions"></div>
          ${!isExam && task.hint ? button('💡 Poproś Iskierkę o podpowiedź', 'pl-hint') : ''}
          <div class="hint" id="pl-hint-text" role="status"></div>
          ${task.type !== 'choice' ? button('Nie wiem', 'pl-skip') : ''}</div>`, back, unit.title);

        let hinted = false;
        const actions = panel.querySelector('#pl-actions');
        const hint = panel.querySelector('#pl-hint');
        actions.setAttribute('role', 'group');
        actions.setAttribute('aria-labelledby', 'pl-question');
        if (hint) {
          hint.setAttribute('aria-controls', 'pl-hint-text');
          hint.setAttribute('aria-expanded', 'false');
          hint.onclick = () => {
            hinted = true;
            review.add(task.id);
            mastered.delete(task.id);
            save();
            panel.querySelector('#pl-dragon').innerHTML = dragon('helping');
            const hintText = panel.querySelector('#pl-hint-text');
            hintText.classList.add('show');
            hintText.textContent = task.hint;
            hint.setAttribute('aria-expanded', 'true');
            hint.hidden = true;
            hintText.tabIndex = -1;
            hintText.focus();
          };
        }
        if (task.type === 'choice') {
          actions.replaceChildren(...shuffle([task.answer, ...task.distractors]).map(option => {
            const control = document.createElement('button');
            control.textContent = option;
            control.onclick = () => grade(option, option === task.answer);
            return control;
          }));
        } else if (task.type === 'write') {
          actions.innerHTML = `<form><input type="text" aria-label="Twoja odpowiedź" maxlength="100" autocomplete="off"
            autocapitalize="none" autocorrect="off" spellcheck="false" required>
            <button type="submit" class="go">Sprawdź</button></form>`;
          actions.querySelector('form').onsubmit = event => {
            event.preventDefault();
            const value = actions.querySelector('input').value.trim();
            if (value) grade(value, [task.answer, ...task.alternatives].some(answer => normalize(answer) === normalize(value)));
          };
        } else {
          buildSentence(task, actions, grade);
        }
        const skip = panel.querySelector('#pl-skip');
        if (skip) skip.onclick = () => grade('', false);

        function grade(given, correct) {
          checked.push({task, given, correct, hinted});
          if (correct && !hinted) {
            mastered.add(task.id);
            review.delete(task.id);
          } else {
            mastered.delete(task.id);
            review.add(task.id);
          }
          if (isExam && checked.length === queue.length) {
            const last = checked.filter(item => item.correct).length;
            exam = {last, best:Math.max(last, exam?.best || 0)};
          }
          save();
          if (isExam) return next(index + 1);
          screen(`<h1>${correct ? 'Dobra odpowiedź!' : 'Powtórzmy razem!'}</h1>${stamp}${bar((index + 1) / queue.length * 100)}
            <div class="card ${correct ? 'good' : 'retry'}">${dragon(correct ? 'celebrate' : 'kind')}
            <p>${task.prompt}</p><p id="pl-given" hidden></p><p><strong>${task.answer}</strong></p><p>${task.explain}</p>
            ${hinted ? '<p>To zadanie trafiło do powtórek.</p>' : ''}
            ${button(index + 1 === queue.length ? 'Zobacz wynik' : 'Dalej →', 'pl-next', 'go')}</div>`, back, unit.title);
          if (!correct && given) {
            const previous = panel.querySelector('#pl-given');
            previous.hidden = false;
            previous.textContent = 'Twoja odpowiedź · ' + given;
          }
          panel.querySelector('#pl-next').onclick = () => next(index + 1);
        }
      }

      function finish() {
        const score = checked.filter(item => item.correct).length;
        const revisit = checked.filter(item => !item.correct || item.hinted);
        screen(`<h1>${modes[mode][0]} · wynik</h1><div class="card">${dragon('celebrate')}
          <div class="question">${score} / ${queue.length} poprawnych odpowiedzi</div>
          <p>${revisit.length ? 'Błędy i zadania z podpowiedzią są w powtórkach.' : 'Brawo, Nadia! Wszystkie zadania rozwiązane samodzielnie.'}</p>
          ${button('Jeszcze raz', 'pl-repeat', 'go')}${review.size ? button('Przejdź do powtórek', 'pl-revisit') : ''}</div>
          ${isExam ? `<h2>Odpowiedzi i wyjaśnienia</h2>${checked.map(({task, correct}) =>
            details((correct ? '✓ ' : '✕ ') + task.prompt, `<p><strong>${task.answer}</strong></p><p>${task.explain}</p>`)).join('')}` : ''}`, menu, unit.title);
        panel.querySelector('#pl-repeat').onclick = () => {
          if (mode === 'review' && !review.size) return reviewMenu();
          begin(mode);
        };
        const revisitButton = panel.querySelector('#pl-revisit');
        if (revisitButton) revisitButton.onclick = reviewMenu;
      }
    }

    return {title:unit.title, percent, menu, screen};
  });

  function buildSentence(task, actions, grade) {
    const words = shuffle(task.words);
    if (words.every((word, i) => word === task.words[i])) words.push(words.shift());
    const selected = [];
    actions.innerHTML = `<p class="muted">Dotykaj wyrazów w wybranej kolejności. W zdaniu dotknij wyrazu, aby go cofnąć.</p>
      <div class="words" id="pl-words" role="group" aria-label="Dostępne wyrazy"></div>
      <div class="words sentence" id="pl-sentence" role="group" aria-label="Układane zdanie"></div>
      ${button('Sprawdź zdanie', 'pl-check', 'go')}`;
    const bank = actions.querySelector('#pl-words');
    const sentence = actions.querySelector('#pl-sentence');
    const check = actions.querySelector('#pl-check');
    const controls = words.map(word => {
      const control = document.createElement('button');
      control.textContent = word;
      control.onclick = () => {
        selected.push(word);
        draw();
        [...sentence.children].at(-1).focus();
      };
      return control;
    });
    bank.append(...controls);
    check.onclick = () => grade(selected.join(' ') + '.', selected.every((word, i) => word === task.words[i]));
    draw();
    function draw() {
      controls.forEach(control => control.disabled = selected.includes(control.textContent));
      sentence.replaceChildren(...selected.map((word, index) => {
        const control = document.createElement('button');
        control.textContent = word;
        control.setAttribute('aria-label', 'Cofnij wyraz ' + word);
        control.onclick = () => {
          selected.splice(index, 1);
          draw();
          controls[words.indexOf(word)].focus();
        };
        return control;
      }));
      check.disabled = selected.length !== words.length;
    }
  }

  function openSubject() {
    if (unitLinks.length === 1) {
      unitLinks[0].menu();
      return;
    }
    unitLinks[0].screen(`<h1>Język polski</h1>${dragon('welcome')}${unitLinks.map((unit, index) =>
      `<button class="subject" data-pl-unit="${index}"><strong>${unit.title}</strong><small>${unit.percent()}%</small></button>`).join('')}`,
      () => showView('home'), 'Start');
    panel.querySelectorAll('[data-pl-unit]').forEach(control => {
      control.onclick = unitLinks[control.dataset.plUnit].menu;
    });
  }

  const refreshSubject = addSubject('Język polski', () =>
    unitLinks.length === 1 ? unitLinks[0].title + ' · ' + unitLinks[0].percent() + '%' : unitLinks.length + ' działy',
    openSubject);
  refreshSubject();
  $('#subjects').lastElementChild.classList.add('polish-subject');
})();

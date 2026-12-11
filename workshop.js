function createWorkshop({ settings, sound, onSelect, onSave, onFinish }) {
  const ui = Object.fromEntries([
    'experience', 'work-picker', 'work-picker-title', 'work-list', 'workshop', 'chapter-name',
    'work-title', 'work-context', 'author-reply', 'author-line', 'ask-author', 'original-details',
    'work-quote', 'work-compare', 'edit-tabs', 'editable', 'edit-question', 'hint', 'hint-text',
    'edit-options', 'draft', 'draft-label', 'draft-line', 'draft-effect', 'next-edit', 'advance',
    'reset', 'saved-draft', 'saved-lines', 'notes', 'notes-title', 'notes-text',
    'notes-quote', 'notes-source', 'notes-date', 'open-notes', 'prologue', 'prologue-title',
    'prologue-text', 'open-manuscript', 'hear-prologue', 'voice-note'
  ].map(id => [id, document.getElementById(id)]));

  const museum = 'https://yalta-museum.ru/ru/ekspozitsija-dom-muzeja-ap-chehova.html';
  const dateLetter = 'https://feb-web.ru/feb/chekhov/texts/sp0/pi9/pi9-092-.htm?cmd=p';
  const objects = {
    window: ['Шторы', 'В сцене шторы прикрыты, чтобы сохранить полумрак сеанса. В музее можно посмотреть, каким был настоящий кабинет Чехова.', '', museum],
    desk: ['Письмо на столе', '7 июля 1900 года Чехов писал из Ялты Максиму Горькому и обещал карандашом подчеркнуть слова, неудобные для сцены.', 'Пишите, пишите и пишите, пишите обыкновенно, по-простецки', dateLetter],
    clock: ['Часы сеанса', 'Сейчас идёт игровая ночь. Время меняется, только когда ты сохраняешь сцену. Можно читать, осматривать комнату и переписывать строки сколько угодно.', '', museum],
  };
  const general = ['Белая дача', 'Кабинет Чехова в Ялте сохранился. Эта игровая ночь объединяет тексты разных лет. Строки в разделе «Оригинал» подлинные; разговор с гостем и варианты правок придуманы.', '', museum];
  const recommended = { easy: 'violin', medium: 'dog', deep: 'sisters' };
  let key;
  let part = 0;
  let task = 0;
  let selections = [];
  let archive = [];
  let finished = false;
  let noteOpener;
  let reacting = false;
  let reading;
  const work = () => workshopWorks[key];
  const chapter = () => work().chapters[part];

  function mood(value) {
    // Restart the acting beat when the same trial is repeated.
    delete ui.experience.dataset.mood;
    void ui.experience.offsetWidth;
    ui.experience.dataset.mood = value;
  }

  function say(line, expression = 'attention') {
    ui['author-line'].textContent = line;
    mood(expression);
  }

  function openNotes(which, opener) {
    const current = work();
    const active = finished ? current?.chapters.at(-1) : current && chapter();
    const reading = current
      ? [current.title, current.history + (settings.level() === 'deep' ? ' ' + current.object : ''), active.quote, current.source, current.chronology]
      : general;
    const [title, body, quote, source, chronology] = objects[which] || reading;
    ui['notes-title'].textContent = title;
    ui['notes-text'].textContent = body;
    ui['notes-quote'].textContent = quote;
    ui['notes-quote'].hidden = !quote;
    ui['notes-source'].href = source;
    ui['notes-date'].href = chronology || source;
    ui['notes-date'].hidden = !chronology;
    noteOpener = opener;
    ui.notes.showModal();
  }

  function fillShelf() {
    ui['work-list'].replaceChildren();
    const featured = recommended[settings.level()];
    Object.entries(workshopWorks).forEach(([id, item]) => {
      const button = document.createElement('button');
      button.type = 'button';
      button.className = 'choice work-card';
      button.dataset.work = id;
      const title = document.createElement('strong');
      title.textContent = item.title;
      const dates = document.createElement('span');
      dates.className = 'work-date';
      const detail = item.shelf ? ` · ${item.shelf}` : '';
      dates.textContent = item.date + detail + (id === featured ? ' · Рекомендуем' : '');
      const pitch = document.createElement('span');
      pitch.textContent = item.pitch;
      button.append(title, dates, pitch);
      ui['work-list'].append(button);
    });
  }

  function showShelf() {
    fillShelf();
    ui['work-picker'].hidden = false;
    ui['work-picker-title'].focus({ preventScroll: true });
    mood('attention');
  }

  function stopReading() {
    if (!reading) return;
    reading = undefined;
    window.speechSynthesis?.cancel();
  }

  function readPrologue() {
    const volume = settings.voiceVolume();
    if (!volume) {
      ui['voice-note'].textContent = 'Для озвучки включи звук в шапке.';
      ui['voice-note'].hidden = false;
      return;
    }

    const voice = window.speechSynthesis?.getVoices().find(item => item.lang.toLowerCase().startsWith('ru'));
    if (!voice) {
      ui['voice-note'].textContent = 'Русский голос в этом браузере пока недоступен. Вступление можно прочитать здесь.';
      ui['voice-note'].hidden = false;
      return;
    }

    stopReading();
    ui['voice-note'].hidden = true;
    const message = new SpeechSynthesisUtterance(work().prologue);
    message.voice = voice;
    message.lang = 'ru-RU';
    message.rate = .94;
    message.volume = volume;
    reading = message;
    message.onend = () => { if (reading === message) reading = undefined; };
    message.onerror = () => {
      if (reading !== message) return;
      reading = undefined;
      ui['voice-note'].textContent = 'Озвучка не запустилась. Вступление можно прочитать здесь.';
      ui['voice-note'].hidden = false;
    };
    window.speechSynthesis.speak(message);
  }

  function fillTask(focus = false) {
    const entry = chapter();
    const item = entry.tasks[task];
    const level = settings.level();
    ui['edit-question'].textContent = item.ask;
    ui['hint-text'].textContent = item.hint;
    ui.hint.open = level === 'easy';
    ui['work-compare'].hidden = level !== 'deep';
    ui['edit-tabs'].replaceChildren();
    entry.tasks.forEach((choice, index) => {
      const button = document.createElement('button');
      button.type = 'button';
      button.className = 'edit-tab';
      button.dataset.task = index;
      button.setAttribute('aria-pressed', String(index === task));
      button.textContent = `Правка ${index + 1}${selections[index] === undefined ? '' : ' ✓'}`;
      ui['edit-tabs'].append(button);
    });
    ui['edit-options'].replaceChildren();
    item.options.forEach(([label, sample], index) => {
      const button = document.createElement('button');
      button.type = 'button';
      button.className = 'choice work-card';
      button.dataset.option = index;
      button.setAttribute('aria-pressed', String(selections[task] === index));
      const heading = document.createElement('strong');
      heading.textContent = label;
      const line = document.createElement('span');
      line.textContent = sample;
      button.append(heading, line);
      ui['edit-options'].append(button);
    });
    ui['next-edit'].hidden = selections[task] === undefined || task === entry.tasks.length - 1;
    const complete = entry.tasks.every((_, index) => selections[index] !== undefined);
    ui.advance.hidden = !complete;
    ui.advance.textContent = part === work().chapters.length - 1 ? 'Сохранить сцену и встретить рассвет' : 'Сохранить сцену и перевести часы';
    if (focus) ui['edit-options'].querySelector('button').focus({ preventScroll: true });
  }

  function showDraft(index, react) {
    const [label, line, effect, cut, ending, response, expression] = chapter().tasks[task].options[index];
    ui.draft.hidden = false;
    ui['draft-label'].textContent = cut ? 'Вычеркнутая строка' : 'Игровой черновик';
    ui['draft-line'].textContent = line;
    ui['draft-line'].classList.toggle('cut-line', Boolean(cut));
    ui['draft-effect'].textContent = effect;
    if (react) {
      reacting = true;
      sound.play(key === 'violin' && part !== 0 ? 'violin' : 'paper');
      say(response || `Попробуем. ${effect}`, expression || (cut ? 'wry' : 'warm'));
    }
  }

  function showChapter() {
    const entry = chapter();
    reacting = false;
    task = 0;
    selections = [];
    ui['chapter-name'].textContent = `${work().title} · ${work().date}`;
    ui['work-title'].textContent = entry.title;
    const previous = archive.at(-1);
    ui['work-context'].textContent = previous ? `${entry.context} В прошлой сцене: ${previous[2]}` : entry.context;
    ui['work-quote'].textContent = entry.quote;
    ui['work-compare'].textContent = entry.compare;
    ui['original-details'].open = true;
    ui['draft-line'].classList.remove('cut-line');
    ui.draft.hidden = true;
    ui.advance.hidden = true;
    ui['next-edit'].hidden = true;
    ui.editable.hidden = false;
    ui['edit-tabs'].hidden = false;
    ui['author-reply'].hidden = false;
    ui['original-details'].hidden = false;
    ui['saved-draft'].hidden = true;
    ui.reset.hidden = true;
    fillTask();
    say(entry.opening || 'Прочтём это место и посмотрим, что можно изменить.');
    ui.workshop.hidden = false;
    ui['work-title'].focus({ preventScroll: true });
  }

  function selectTask(index) {
    task = index;
    reacting = false;
    fillTask(true);
    const selection = selections[task];
    ui.draft.hidden = selection === undefined;
    if (selection !== undefined) showDraft(selection, false);
  }

  function showEnding() {
    finished = true;
    const final = archive.at(-1);
    ui['chapter-name'].textContent = 'Рассвет · Сеанс завершён';
    ui['work-title'].textContent = final[4] || work().title;
    ui['work-context'].textContent = final[2];
    ui['author-reply'].hidden = true;
    ui['original-details'].hidden = true;
    ui['edit-tabs'].hidden = true;
    ui.editable.hidden = true;
    ui['next-edit'].hidden = true;
    ui.advance.hidden = true;
    ui.draft.hidden = false;
    ui['draft-label'].textContent = 'Строка, которую ты оставил';
    ui['draft-line'].textContent = final[1];
    ui['draft-effect'].textContent = 'За шторами светает. На сегодня рукопись закрыта.';
    ui['draft-line'].classList.remove('cut-line');
    ui['saved-lines'].replaceChildren();
    archive.forEach(([label, line, effect, cut]) => {
      const item = document.createElement('li');
      item.textContent = `${label}: ${line}`;
      item.classList.toggle('cut-line', Boolean(cut));
      ui['saved-lines'].append(item);
    });
    ui['saved-draft'].hidden = false;
    ui['saved-draft'].open = false;
    ui.reset.hidden = false;
    ui['work-title'].focus({ preventScroll: true });
    onFinish();
  }

  function reset() {
    stopReading();
    key = undefined;
    part = 0;
    finished = false;
    archive = [];
    ui.workshop.hidden = true;
    ui['work-picker'].hidden = true;
    ui.prologue.hidden = true;
    delete ui.experience.dataset.work;
    delete ui.experience.dataset.mood;
  }

  ui['work-list'].addEventListener('click', event => {
    const card = event.target.closest('[data-work]');
    if (!card) return;
    key = card.dataset.work;
    ui.experience.dataset.work = key;
    ui['work-picker'].hidden = true;
    onSelect(work());
    ui['prologue-title'].textContent = work().title;
    ui['prologue-text'].textContent = work().prologue;
    ui['voice-note'].hidden = true;
    ui.prologue.hidden = false;
    ui['prologue-title'].focus({ preventScroll: true });
  });
  ui['hear-prologue'].addEventListener('click', readPrologue);
  ui['open-manuscript'].addEventListener('click', () => {
    stopReading();
    ui.prologue.hidden = true;
    showChapter();
  });
  document.addEventListener('svecha:sound', () => {
    if (!settings.voiceVolume()) stopReading();
  });
  ui['edit-tabs'].addEventListener('click', event => {
    const button = event.target.closest('[data-task]');
    if (button) selectTask(Number(button.dataset.task));
  });
  ui['edit-options'].addEventListener('click', event => {
    const button = event.target.closest('[data-option]');
    if (!button) return;
    const index = Number(button.dataset.option);
    selections[task] = index;
    fillTask();
    const selected = ui['edit-options'].querySelector(`[data-option="${index}"]`);
    selected.focus({ preventScroll: true });
    showDraft(index, true);
  });
  ui['next-edit'].addEventListener('click', () => selectTask(task + 1));
  ui['ask-author'].addEventListener('click', () => {
    const entry = chapter();
    const current = selections[task];
    if (current !== undefined && !reacting) {
      showDraft(current, true);
    } else {
      const guidance = settings.level() === 'deep' ? entry.compare : entry.tasks[task].hint;
      say(guidance, 'thought');
    }
  });
  ui.advance.addEventListener('click', () => {
    const entry = chapter();
    if (finished || !entry.tasks.every((_, i) => selections[i] !== undefined)) return;
    entry.tasks.forEach((item, index) => archive.push(item.options[selections[index]]));
    part += 1;
    sound.play('paper');
    onSave(part, part === work().chapters.length);
    if (part === work().chapters.length) showEnding();
    else showChapter();
  });
  ui['open-notes'].addEventListener('click', () => openNotes(undefined, ui['open-notes']));
  ui.notes.addEventListener('close', () => noteOpener?.focus({ preventScroll: true }));
  document.addEventListener('svecha:level', () => {
    if (!ui['work-picker'].hidden) fillShelf();
    if (key && !finished) fillTask();
  });

  return { showShelf, reset, openNotes };
}

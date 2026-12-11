const scene = document.querySelector('#experience');
const atlas = document.querySelector('.atlas');
const opening = document.querySelector('#opening');
const topBar = document.querySelector('#top');
const main = document.querySelector('#main');
const enter = document.querySelector('#enter');
const briefing = document.querySelector('#briefing');
const briefingTitle = document.querySelector('#briefing-title');
const meet = document.querySelector('#meet');
const skip = document.querySelector('#skip');
const replay = document.querySelector('#replay');
const reset = document.querySelector('#reset');
const episodeName = document.querySelector('#episode-name');
const episodePlace = document.querySelector('#episode-place');
const episodeStep = document.querySelector('#episode-step');
const sources = document.querySelector('#sources');
const candles = [...document.querySelectorAll('.candle')];
const clock = document.querySelector('#game-clock');
const roomControls = document.querySelector('#room-controls');
const knock = document.querySelector('#knock');
const notes = document.querySelector('#open-notes');
const moment = document.querySelector('#candle-moment');

const settings = createGameSettings();
const sound = settings.sound;
const times = ['22:30', '00:20', '03:10', '06:00'];
const timeline = [
  ['approach', 1750],
  ['window', 3250],
  ['room', 4750],
];
const phaseStatus = {
  ritual: ['Вход в сеанс', 'Стол сеанса', 'До сеанса'],
  briefing: ['Чехов откликнулся', 'Ялта · около 1900', 'Связь открыта'],
  map: ['В гостях у Чехова', 'Ялта', 'Карта'],
  approach: ['В гостях у Чехова', 'Ялта', 'Путь к Белой даче'],
  window: ['В гостях у Чехова', 'Белая дача', 'У окна'],
  room: ['В гостях у Чехова', 'Кабинет · Белая дача', 'Можно осмотреться'],
  greeting: ['В гостях у Чехова', 'Кабинет · Белая дача', 'Выбор рукописи'],
  workshop: ['Черновик', 'Кабинет · Белая дача'],
  dawn: ['Черновик', 'Кабинет · Белая дача', 'Рассвет'],
};
let pending = [];
let toastTimer;
let spent = 0;
let storyTitle = '';
// Convert landmarks in the illustration to coordinates in the current cover crop.
function alignMap() {
  const width = atlas.clientWidth;
  const height = atlas.clientHeight;
  if (!width || !height) return;
  const scale = Math.max(width / 1672, height / 941);
  const compact = width <= 636;
  const offsetX = (width - 1672 * scale) * (compact ? 1 : .64);
  const offsetY = (height - 941 * scale) * .5;
  const windowX = offsetX + 1394 * scale;
  const windowY = offsetY + 372 * scale;
  const cityX = offsetX + 1050 * scale;
  const cityY = offsetY + 610 * scale;
  const ritualScale = compact ? Math.max(width / 1672, height * .56 / 941) : scale;
  const ritualOffsetX = (width - 1672 * ritualScale) * (compact ? .86 : .73);
  const ritualX = ritualOffsetX + 938 * ritualScale;
  const ritualY = (compact ? 0 : offsetY) + 352 * ritualScale;

  atlas.style.setProperty('--origin-x', `${windowX}px`);
  atlas.style.setProperty('--origin-y', `${windowY}px`);
  atlas.style.setProperty('--map-pan-x', `${width * .53 - windowX}px`);
  atlas.style.setProperty('--map-pan-y', `${height * .5 - windowY}px`);
  atlas.style.setProperty('--dacha-x', `${Math.max(135, Math.min(windowX - 10, width - 12))}px`);
  atlas.style.setProperty('--dacha-y', `${Math.max(12, windowY + 14)}px`);
  atlas.style.setProperty('--city-x', `${Math.max(12, Math.min(cityX, width - 80))}px`);
  atlas.style.setProperty('--city-y', compact ? '21%' : `${cityY}px`);
  scene.style.setProperty('--wick-x', `${ritualX}px`);
  scene.style.setProperty('--wick-y', `${ritualY}px`);
  scene.style.setProperty('--ritual-width', `${1672 * ritualScale}px`);
}


function renderHeader() {
  const phase = scene.dataset.phase;
  const [name, place, action] = phaseStatus[phase];
  const inRoom = ['room', 'greeting', 'workshop', 'dawn'].includes(phase);
  episodeName.textContent = storyTitle || name;
  episodeName.removeAttribute('href');
  episodePlace.textContent = place;
  episodeStep.textContent = action || `Свеча ${spent + 1} из ${candles.length}`;
  clock.hidden = !inRoom;
  clock.textContent = times[spent];
  clock.setAttribute('datetime', times[spent]);
  notes.hidden = phase === 'ritual' || phase === 'briefing';

  candles.forEach((candle, index) => {
    const state = index < spent ? 'spent' : index === spent && phase !== 'ritual' ? 'lit' : 'waiting';
    const label = { spent: 'погасла', lit: 'горит', waiting: 'не горит' }[state];
    candle.dataset.state = state;
    candle.setAttribute('aria-label', `Свеча ${index + 1} ${label}`);
    if (state === 'lit') candle.setAttribute('aria-current', 'step');
    else candle.removeAttribute('aria-current');
  });
}

function setPhase(phase) {
  scene.dataset.phase = phase;
  briefing.hidden = phase !== 'briefing';
  roomControls.hidden = phase !== 'room';
  sources.hidden = phase === 'ritual' || phase === 'briefing';
  renderHeader();
}

function clearTimeline() {
  pending.forEach(window.clearTimeout);
  pending = [];
}

function clearMoment() {
  window.clearTimeout(toastTimer);
  moment.hidden = true;
  candles.forEach(candle => delete candle.dataset.extinguishing);
}

function showRoom(moveFocus) {
  clearTimeline();
  setPhase('room');
  replay.hidden = false;
  if (moveFocus) knock.focus({ preventScroll: true });
  skip.hidden = true;
  sound.play('wind');
}

const workshop = createWorkshop({
  settings,
  sound,
  onSelect(work) {
    storyTitle = work.title;
    setPhase('workshop');
    window.scrollTo(0, 0);
  },
  onSave(part, isLast) {
    clearMoment();
    spent = part;
    renderHeader();
    candles[part - 1].dataset.extinguishing = '';
    moment.textContent = isLast
      ? 'Последняя свеча погасла. Начинает светать.'
      : `Сцена сохранена · ${times[part]}. Горит следующая свеча.`;
    moment.hidden = false;
    toastTimer = window.setTimeout(clearMoment, 3700);
  },
  onFinish() {
    setPhase('dawn');
    window.scrollTo(0, 0);
  },
});

function resetProgress() {
  clearTimeline();
  clearMoment();
  spent = 0;
  storyTitle = '';
  workshop.reset();
  replay.hidden = true;
  skip.hidden = true;
}

function start() {
  void sound.start();
  opening.hidden = true;
  topBar.hidden = false;
  main.hidden = false;
  window.scrollTo(0, 0);
  resetProgress();
  setPhase('briefing');
  alignMap();
  briefingTitle.focus({ preventScroll: true });
}

function visit() {
  clearTimeline();
  setPhase('map');
  skip.hidden = false;
  skip.focus({ preventScroll: true });
  if (settings.reduceMotion()) {
    pending = [window.setTimeout(() => showRoom(document.activeElement === skip), 1700)];
    return;
  }
  pending = timeline.map(([phase, delay]) => window.setTimeout(() => {
    if (phase === 'room') showRoom(document.activeElement === skip);
    else setPhase(phase);
  }, delay));
}

function greet() {
  sound.play('knock');
  setPhase('greeting');
  workshop.showShelf();
}

function resetSession() {
  sound.stop();
  resetProgress();
  setPhase('ritual');
  topBar.hidden = true;
  main.hidden = true;
  opening.hidden = false;
  window.scrollTo(0, 0);
  enter.focus({ preventScroll: true });
}

new ResizeObserver(alignMap).observe(atlas);
alignMap();
enter.addEventListener('click', start);
meet.addEventListener('click', visit);
replay.addEventListener('click', start);
skip.addEventListener('click', () => showRoom(true));
knock.addEventListener('click', greet);
reset.addEventListener('click', resetSession);
roomControls.addEventListener('click', event => {
  const button = event.target.closest('[data-note]');
  if (button) workshop.openNotes(button.dataset.note, button);
});

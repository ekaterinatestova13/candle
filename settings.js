function loadGameSettings() {
  const defaults = { sound: true, volume: 65, reducedMotion: false, level: 'easy' };
  try {
    const saved = JSON.parse(window.localStorage.getItem('svecha-settings') || '{}');
    return {
      sound: typeof saved.sound === 'boolean' ? saved.sound : defaults.sound,
      volume: Number.isFinite(saved.volume) ? Math.min(100, Math.max(0, saved.volume)) : defaults.volume,
      reducedMotion: saved.reducedMotion === true,
      level: Object.hasOwn(levels, saved.level) ? saved.level : defaults.level,
    };
  } catch {
    return defaults;
  }
}

function createGameSettings() {
  const values = loadGameSettings();
  const panel = document.querySelector('#settings');
  const open = document.querySelector('#open-settings');
  const toggle = document.querySelector('#sound');
  const volume = document.querySelector('#volume');
  const output = document.querySelector('#volume-value');
  const sample = document.querySelector('#sound-sample');
  const motion = document.querySelector('#reduce-motion');
  const levelControls = [...document.querySelectorAll('[data-level]')];
  const systemMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const sound = createRoomSound(values);
  const reduceMotion = () => values.reducedMotion || systemMotion.matches;

  function save() {
    try {
      window.localStorage.setItem('svecha-settings', JSON.stringify(values));
    } catch {
      // The settings still work for this visit if storage is unavailable.
    }
  }

  function renderSound() {
    toggle.setAttribute('aria-pressed', String(values.sound));
    toggle.title = values.sound ? 'Выключить звук' : 'Включить звук';
    volume.value = values.volume;
    output.value = `${values.volume}%`;
  }

  function renderMotion() {
    motion.checked = reduceMotion();
    motion.disabled = systemMotion.matches;
    document.documentElement.dataset.motion = reduceMotion() ? 'reduced' : 'full';
  }

  function refreshSound() {
    renderSound();
    sound.refresh();
    save();
    document.dispatchEvent(new Event('svecha:sound'));
  }

  open.addEventListener('click', () => panel.showModal());
  panel.addEventListener('close', () => open.focus({ preventScroll: true }));
  toggle.addEventListener('click', () => {
    values.sound = !values.sound;
    refreshSound();
  });
  volume.addEventListener('input', () => {
    values.volume = Number(volume.value);
    refreshSound();
  });
  sample.addEventListener('click', async () => {
    values.sound = true;
    if (values.volume === 0) values.volume = 35;
    refreshSound();
    await sound.start();
    sound.play('knock');
  });
  motion.addEventListener('change', () => {
    values.reducedMotion = motion.checked;
    renderMotion();
    save();
  });
  systemMotion.addEventListener('change', renderMotion);
  levelControls.forEach(control => {
    control.value = values.level;
    control.addEventListener('change', () => {
      values.level = control.value;
      levelControls.forEach(other => { other.value = values.level; });
      save();
      document.dispatchEvent(new Event('svecha:level'));
    });
  });

  renderSound();
  renderMotion();

  return { sound, reduceMotion, level: () => values.level, voiceVolume: () => values.sound ? values.volume / 100 : 0 };
}

function createRoomSound(settings) {
  let context;
  let noise;
  let master;
  let ambience;
  let active = false;

  function prepare() {
    const Audio = window.AudioContext || window.webkitAudioContext;
    if (!Audio) return;

    context = new Audio();
    master = context.createGain();
    master.gain.value = 0;
    master.connect(context.destination);

    const seconds = 6;
    noise = context.createBuffer(1, context.sampleRate * seconds, context.sampleRate);
    const samples = noise.getChannelData(0);
    for (let i = 0; i < samples.length; i++) samples[i] = Math.random() * 2 - 1;

    const wind = context.createBufferSource();
    const filter = context.createBiquadFilter();
    ambience = context.createGain();
    ambience.gain.value = 0;
    wind.buffer = noise;
    wind.loop = true;
    filter.type = 'lowpass';
    filter.frequency.value = 280;
    wind.connect(filter).connect(ambience).connect(master);
    wind.start();
  }

  function updateLevels() {
    if (!context) return;
    master.gain.setTargetAtTime(settings.sound ? settings.volume / 100 : 0, context.currentTime, .035);
    ambience.gain.setTargetAtTime(active ? .085 : 0, context.currentTime, .22);
  }

  async function start() {
    active = true;
    if (!settings.sound) return;
    if (!context) prepare();
    updateLevels();
    if (context?.state === 'suspended') {
      try {
        await context.resume();
      } catch {
        // A subsequent explicit interaction can retry audio activation.
      }
    }
  }

  function stop() {
    active = false;
    updateLevels();
  }

  function refresh() {
    if (active && settings.sound) void start();
    else updateLevels();
  }

  function rustle(time, length, volume, frequency) {
    const source = context.createBufferSource();
    const filter = context.createBiquadFilter();
    const envelope = context.createGain();
    source.buffer = noise;
    filter.type = 'lowpass';
    filter.frequency.value = frequency;
    envelope.gain.setValueAtTime(0, time);
    envelope.gain.linearRampToValueAtTime(volume, time + .025);
    envelope.gain.exponentialRampToValueAtTime(.0001, time + length);
    source.connect(filter).connect(envelope).connect(master);
    source.start(time, Math.random() * .65, length);
  }

  function bowedPhrase(time) {
    [293.66, 261.63, 220].forEach((frequency, index) => {
      const start = time + index * .29;
      const oscillator = context.createOscillator();
      const filter = context.createBiquadFilter();
      const envelope = context.createGain();
      oscillator.type = 'triangle';
      oscillator.frequency.value = frequency;
      filter.type = 'lowpass';
      filter.frequency.value = 980;
      envelope.gain.setValueAtTime(0, start);
      envelope.gain.linearRampToValueAtTime(.043, start + .08);
      envelope.gain.exponentialRampToValueAtTime(.0001, start + .42);
      oscillator.connect(filter).connect(envelope).connect(master);
      oscillator.start(start);
      oscillator.stop(start + .45);
    });
  }

  function play(action) {
    if (!settings.sound || context?.state !== 'running') return;
    const time = context.currentTime;
    if (action === 'violin') {
      bowedPhrase(time);
    } else if (action === 'knock') {
      rustle(time, .115, .23, 525);
      rustle(time + .18, .125, .19, 420);
    } else if (action === 'steps' || action === 'door') {
      rustle(time, .31, .17, 210);
      if (action === 'steps') rustle(time + .24, .33, .13, 160);
    } else if (action === 'seal') {
      rustle(time, .22, .125, 460);
    } else {
      rustle(time, .56, .09, action === 'wind' ? 650 : 1850);
    }
  }

  return { play, refresh, start, stop };
}

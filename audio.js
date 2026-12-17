(() => {
  'use strict';

  function player(name, volume, loop = false) {
    const track = new Audio('assets/audio/' + name + '.wav');
    track.volume = volume;
    track.loop = loop;
    track.preload = 'none';
    return track;
  }

  const menu = player('menu', .33, true);
  const battle = player('battle', .34, true);
  const effects = { win: player('win', .57), lose: player('lose', .57) };
  let background = null;
  let effect = null;
  let enabled = true;
  let armed = false;

  function play(track) {
    if (track && track.paused) void track.play().catch(() => {});
  }

  function stopEffect() {
    if (!effect) return;
    effect.pause();
    effect = null;
  }

  function setScene(screen, soundEnabled) {
    enabled = soundEnabled;
    const next = !armed || !enabled || screen === 'title' || screen === 'result'
      ? null : screen === 'battle' ? battle : menu;
    if (next !== background) {
      background?.pause();
      background = next;
      if (next === battle) battle.currentTime = 0;
    }
    if (!enabled || screen !== 'result') stopEffect();
    play(background);
  }

  function unlock() {
    armed = true;
  }

  function outcome(result) {
    if (!armed || !enabled || !effects[result]) return;
    stopEffect();
    effect = effects[result];
    effect.currentTime = 0;
    play(effect);
  }

  window.XiuAudio = { setScene, unlock, outcome };
})();

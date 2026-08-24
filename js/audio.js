// Procedural WebAudio: created lazily on first user gesture. Mute persists ('ssSound' = '0').
var Sfx = (function () {
  var ctx = null;
  var muted = false;
  try { muted = localStorage.getItem('ssSound') === '0'; } catch (e) {}

  function ensure() {
    if (!ctx) {
      var AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      ctx = new AC();
    }
    if (ctx.state === 'suspended') ctx.resume();
    return ctx;
  }

  function toggle() {
    muted = !muted;
    try { localStorage.setItem('ssSound', muted ? '0' : '1'); } catch (e) {}
    return muted;
  }

  function tone(freq, dur, type, vol, slideTo) {
    if (muted) return;
    var c = ensure();
    if (!c) return;
    var osc = c.createOscillator();
    var gain = c.createGain();
    osc.type = type || 'square';
    osc.frequency.setValueAtTime(freq, c.currentTime);
    if (slideTo) {
      osc.frequency.exponentialRampToValueAtTime(slideTo, c.currentTime + dur);
    }
    gain.gain.setValueAtTime(vol || 0.08, c.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.0001, c.currentTime + dur);
    osc.connect(gain);
    gain.connect(c.destination);
    osc.start();
    osc.stop(c.currentTime + dur);
  }

  return {
    unlock: function () { ensure(); },
    muted: function () { return muted; },
    toggle: toggle,
    place: function () { tone(520, 0.09, 'square', 0.07); },
    wrong: function () { tone(220, 0.25, 'sawtooth', 0.1, 90); },
    hint: function () { tone(700, 0.12, 'triangle', 0.09); setTimeout(function () { tone(500, 0.15, 'triangle', 0.09); }, 120); },
    win: function () {
      [523, 659, 784, 1046].forEach(function (f, i) {
        setTimeout(function () { tone(f, 0.18, 'square', 0.09); }, i * 140);
      });
    },
    lose: function () {
      [400, 320, 250, 160].forEach(function (f, i) {
        setTimeout(function () { tone(f, 0.22, 'sawtooth', 0.1); }, i * 160);
      });
    },
    meow: function () { tone(600, 0.28, 'triangle', 0.08, 900); }
  };
})();

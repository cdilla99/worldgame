/*
 * Answer and finish recipes adapted from Bencho (Paid, Bump, Landed):
 * https://github.com/cabralorenzo/bencho/blob/main/sounds/sounds.ts
 * MIT License
 * Copyright (c) 2026 Lorenzo Cabra
 *
 * Permission is hereby granted, free of charge, to any person obtaining a copy
 * of this software and associated documentation files (the "Software"), to deal
 * in the Software without restriction, including without limitation the rights
 * to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
 * copies of the Software, and to permit persons to whom the Software is
 * furnished to do so, subject to the following conditions:
 * The above copyright notice and this permission notice shall be included in all
 * copies or substantial portions of the Software.
 * THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
 * IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
 * FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
 * AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
 * LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
 * OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
 * SOFTWARE.
 */
// Synthesized feedback through one shared mute/volume bus.
(function () {
  'use strict';

  var ctx = null;
  var master = null;
  var compressor = null;
  var enabled = true;
  var nodes = 0;
  var MAX = 32;

  function init() {
    if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return; }
    try {
      var C = window.AudioContext || window.webkitAudioContext;
      if (!C) return;
      ctx = new C();
    } catch (e) { return; }

    compressor = ctx.createDynamicsCompressor();
    compressor.threshold.value = -18;
    compressor.knee.value = 8;
    compressor.ratio.value = 4;
    compressor.attack.value = 0.003;
    compressor.release.value = 0.15;
    compressor.connect(ctx.destination);

    master = ctx.createGain();
    master.gain.value = 0.6;
    master.connect(compressor);
  }

  function ok() { return ctx && master && enabled; }
  function tick() { if (nodes >= MAX) return false; nodes++; return true; }
  function release() { nodes = Math.max(0, nodes - 1); }

  /**
   * Core voice — warm sine with optional harmonics.
   * Uses smooth exponential ramps to avoid clicks.
   */
  function voice(freq, start, dur, type, vol, detune) {
    if (!ok() || !tick()) return;
    var t = ctx.currentTime + start;
    var o = ctx.createOscillator();
    var g = ctx.createGain();
    o.type = type || 'sine';
    o.frequency.setValueAtTime(freq, t);
    if (detune) o.detune.setValueAtTime(detune, t);

    var v = vol || 0.15;
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(v, t + 0.008);
    g.gain.setValueAtTime(v, t + dur * 0.5);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);

    o.connect(g);
    g.connect(master);
    o.start(t);
    o.stop(t + dur + 0.02);
    o.onended = function () { release(); try { o.disconnect(); g.disconnect(); } catch (e) {} };
  }

  /**
   * Pad voice — longer, softer, for chords and ambiance.
   */
  function pad(freq, start, dur, vol, detune) {
    if (!ok() || !tick()) return;
    var t = ctx.currentTime + start;
    var o = ctx.createOscillator();
    var g = ctx.createGain();
    o.type = 'sine';
    o.frequency.setValueAtTime(freq, t);
    if (detune) o.detune.setValueAtTime(detune, t);

    var v = vol || 0.08;
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(v, t + 0.04);
    g.gain.setValueAtTime(v, t + dur * 0.4);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);

    o.connect(g);
    g.connect(master);
    o.start(t);
    o.stop(t + dur + 0.02);
    o.onended = function () { release(); try { o.disconnect(); g.disconnect(); } catch (e) {} };
  }

  /**
   * Filtered noise — soft percussive texture.
   */
  function noise(start, dur, vol, freq) {
    if (!ok() || !tick()) return;
    var t = ctx.currentTime + start;
    var bufSize = Math.floor(ctx.sampleRate * dur);
    var buf = ctx.createBuffer(1, bufSize, ctx.sampleRate);
    var data = buf.getChannelData(0);
    for (var i = 0; i < bufSize; i++) data[i] = Math.random() * 2 - 1;

    var src = ctx.createBufferSource();
    src.buffer = buf;

    var flt = ctx.createBiquadFilter();
    flt.type = 'bandpass';
    flt.frequency.value = freq || 3000;
    flt.Q.value = 2;

    var g = ctx.createGain();
    g.gain.setValueAtTime(vol || 0.05, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);

    src.connect(flt);
    flt.connect(g);
    g.connect(master);
    src.start(t);
    src.stop(t + dur + 0.01);
    src.onended = function () { release(); try { src.disconnect(); flt.disconnect(); g.disconnect(); } catch (e) {} };
  }

  /**
   * Pitch sweep — for swoops and transitions.
   */
  function bend(startFreq, endFreq, start, dur, type, vol) {
    if (!ok() || !tick()) return;
    var t = ctx.currentTime + start;
    var o = ctx.createOscillator();
    var g = ctx.createGain();
    o.type = type || 'sine';
    o.frequency.setValueAtTime(startFreq, t);
    o.frequency.exponentialRampToValueAtTime(endFreq, t + dur);

    var v = vol || 0.1;
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(v, t + 0.005);
    g.gain.setValueAtTime(v * 0.8, t + dur * 0.5);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);

    o.connect(g);
    g.connect(master);
    o.start(t);
    o.stop(t + dur + 0.02);
    o.onended = function () { release(); try { o.disconnect(); g.disconnect(); } catch (e) {} };
  }

  // Only the three selected MIT recipes are bundled. No React, SDK or audio files.
  var FEEDBACK = {
    correct: [
      { hz: 587, ms: 170, gain: 0.05, cut: 2600, atk: 5 },
      { hz: 880, ms: 280, gain: 0.046, cut: 2800, atk: 6, at: 95 },
      { hz: 1760, ms: 200, gain: 0.009, atk: 8, at: 100 }
    ],
    wrong: [
      { hz: 208, to: 165, ms: 120, gain: 0.03, cut: 520, atk: 10 }
    ],
    complete: [
      { hz: 330, to: 620, ms: 120, gain: 0.018, wave: 'triangle', cut: 1400, atk: 30 },
      { hz: 784, ms: 120, gain: 0.04, cut: 2600, atk: 4, at: 70 },
      { hz: 1047, ms: 130, gain: 0.04, cut: 2800, atk: 4, at: 140 },
      { hz: 1319, ms: 520, gain: 0.044, cut: 3000, atk: 5, at: 210 },
      { hz: 2638, ms: 320, gain: 0.007, atk: 8, at: 215 }
    ]
  };

  function feedback(kind) {
    if (!ok()) return;
    if (ctx.state === 'suspended') ctx.resume();
    FEEDBACK[kind].forEach(function (note) {
      if (!tick()) return;
      var t = ctx.currentTime + (note.at || 0) / 1000;
      var end = t + note.ms / 1000;
      var oscillator = ctx.createOscillator();
      var gain = ctx.createGain();
      oscillator.type = note.wave || 'sine';
      oscillator.frequency.setValueAtTime(note.hz, t);
      if (note.to) oscillator.frequency.exponentialRampToValueAtTime(note.to, end);
      gain.gain.setValueAtTime(0.0001, t);
      gain.gain.exponentialRampToValueAtTime(note.gain * 1.7, t + note.atk / 1000);
      gain.gain.exponentialRampToValueAtTime(0.0001, end);
      var filter = null;
      if (note.cut) {
        filter = ctx.createBiquadFilter();
        filter.type = 'lowpass';
        filter.frequency.value = note.cut;
        oscillator.connect(filter);
        filter.connect(gain);
      } else {
        oscillator.connect(gain);
      }
      gain.connect(master);
      oscillator.onended = function () {
        release();
        oscillator.disconnect();
        gain.disconnect();
        if (filter) filter.disconnect();
      };
      oscillator.start(t);
      oscillator.stop(end + 0.02);
    });
  }

  // Musical frequencies (equal temperament)
  var NOTE = {
    C4: 261.63, D4: 293.66, E4: 329.63, F4: 349.23, G4: 392.00, A4: 440.00, B4: 493.88,
    C5: 523.25, D5: 587.33, E5: 659.25, F5: 698.46, G5: 783.99, A5: 880.00, B5: 987.77,
    C6: 1046.50, D6: 1174.66, E6: 1318.51
  };

  window.AudioEngine = {

    init: function () { init(); },

    // Short interaction feedback, initialized inside the user's click gesture.
    playInterfaceClick: function () {
      if (!enabled) return;
      init();
      if (!ok()) return;
      voice(NOTE.E4, 0, 0.04, 'sine', 0.025);
    },

    /**
     * Round start — bright two-note chime. Anticipation.
     */
    playRoundStart: function (streak) {
      if (!ok()) return;
      if (ctx.state === 'suspended') ctx.resume();
      streak = streak || 0;

      voice(NOTE.G5, 0, 0.12, 'sine', 0.14);
      voice(NOTE.G5, 0, 0.12, 'triangle', 0.05);
      voice(NOTE.C6, 0.08, 0.18, 'sine', 0.16);
      voice(NOTE.C6, 0.08, 0.18, 'triangle', 0.05);
      noise(0.02, 0.06, 0.02, 6000);

      if (streak >= 3) {
        voice(NOTE.C6 * 2, 0.12, 0.1, 'sine', 0.05, 6);
      }
    },

    /**
     * Submit click — soft tactile tap.
     */
    playSubmitClick: function () {
      if (!ok()) return;
      if (ctx.state === 'suspended') ctx.resume();
      voice(NOTE.G4, 0, 0.04, 'sine', 0.032);
    },

    /**
     * Correct answer: one short ascending confirmation, without streak layering.
     */
    playCorrect: function (pointsEarned, streak) {
      feedback('correct');
    },

    /**
     * Wrong answer: a quiet, low-pitched tap.
     */
    playWrong: function () {
      feedback('wrong');
    },

    /**
     * Near miss: the same gentle wrong-answer cue; visual guidance gives proximity.
     */
    playNearMiss: function () {
      feedback('wrong');
    },

    /**
     * Reveal clue — mysterious descending shimmer then upward pop.
     */
    playReveal: function () {
      if (!ok()) return;
      if (ctx.state === 'suspended') ctx.resume();

      voice(NOTE.E6, 0, 0.06, 'sine', 0.08);
      voice(NOTE.C6, 0.04, 0.06, 'sine', 0.08);
      voice(NOTE.G5, 0.08, 0.06, 'sine', 0.09);
      voice(NOTE.C5, 0.12, 0.15, 'sine', 0.1);
      pad(NOTE.C4, 0.1, 0.2, 0.04);
      noise(0.05, 0.04, 0.02, 4000);
    },

    /**
     * Speed bonus — cascading sparkle pings.
     */
    playSpeedBonus: function () {
      if (!ok()) return;
      if (ctx.state === 'suspended') ctx.resume();

      var pings = [NOTE.E5, NOTE.G5, NOTE.A5, NOTE.C6, NOTE.E6];
      for (var i = 0; i < pings.length; i++) {
        voice(pings[i], i * 0.045, 0.08, 'sine', 0.09);
        voice(pings[i] * 2, i * 0.045, 0.05, 'sine', 0.03);
      }
      pad(NOTE.E6, 0.22, 0.25, 0.06, 5);
      pad(NOTE.E6, 0.22, 0.25, 0.06, -5);
    },

    /**
     * Game end: a brief ascending finish, separate from answer feedback.
     */
    playGameEnd: function () {
      feedback('complete');
    },

    /**
     * Timer warning — clean pips.
     */
    playTimerWarning: function (level) {
      if (!ok()) return;
      if (ctx.state === 'suspended') ctx.resume();

      var beats = level === 'high' ? 3 : level === 'medium' ? 2 : 1;
      var freq = level === 'high' ? NOTE.A5 : level === 'medium' ? NOTE.E5 : NOTE.A4;
      var vol = level === 'high' ? 0.1 : 0.07;

      for (var i = 0; i < beats; i++) {
        voice(freq, i * 0.09, 0.05, 'sine', vol);
      }
    },

    /**
     * National anthem — sine lead with triangle bass.
     */
    playAnthem: function (countryName) {
      if (!ok()) return;
      if (ctx.state === 'suspended') ctx.resume();

      var notes = window.Anthems && window.Anthems.get(countryName);
      if (!notes || !notes.length) return;

      var offset = 0;
      for (var i = 0; i < notes.length; i++) {
        var freq = notes[i][0];
        var dur = notes[i][1];
        voice(freq, offset, dur * 0.9, 'sine', 0.14);
        voice(freq, offset, dur * 0.85, 'sine', 0.04, 5);
        pad(freq * 0.5, offset, dur * 0.7, 0.05);
        offset += dur;
      }
      var lastFreq = notes[notes.length - 1][0];
      pad(lastFreq, offset, 0.4, 0.08);
      pad(lastFreq * 1.5, offset, 0.35, 0.05);
      pad(lastFreq * 0.5, offset, 0.5, 0.05);
    },

    getActiveNodeCount: function () { return nodes; },

    setVolume: function (v) {
      if (!master || !ctx) return;
      master.gain.setValueAtTime(Math.max(0, Math.min(1, v)) * 0.6, ctx.currentTime);
    },

    isEnabled: function () { return enabled; },

    setEnabled: function (v) {
      enabled = !!v;
      if (master && ctx) {
        master.gain.setValueAtTime(enabled ? 0.6 : 0, ctx.currentTime);
      }
    }
  };
})();

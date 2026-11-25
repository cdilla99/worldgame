import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

const source = fs.readFileSync(new URL('../audio-engine.js', import.meta.url), 'utf8');

function harness(available = true) {
  const oscillators = [], gains = [];
  let contexts = 0;
  const param = () => ({ value: 0, ramps: [], setValueAtTime(v) { this.value = v; }, exponentialRampToValueAtTime(v, time) { this.ramps.push({value:v,time}); } });
  const node = () => ({ connect(target) { this.target = target; return target; }, disconnect() { this.disconnected = true; } });
  class Context {
    constructor() { contexts++; this.currentTime = 0; this.state = 'running'; this.destination = {}; }
    createDynamicsCompressor() {
      return { ...node(), threshold: param(), knee: param(), ratio: param(), attack: param(), release: param() };
    }
    createGain() { const n = { ...node(), gain: param() }; gains.push(n); return n; }
    createBiquadFilter() { return { ...node(), frequency: param(), Q: param() }; }
    createOscillator() {
      const n = { ...node(), frequency: param(), start(t) { this.startTime = t; }, stop(t) { this.stopTime = t; } };
      oscillators.push(n); return n;
    }
  }
  const window = available ? { AudioContext: Context } : {};
  vm.runInNewContext(source, { window });
  return { audio: window.AudioEngine, oscillators, gains, contexts: () => contexts };
}

test('answer and finish cues share one context, stay brief, and release their audio graph', () => {
  const h = harness();
  h.audio.init();
  for (const method of ['playCorrect', 'playWrong', 'playNearMiss', 'playGameEnd']) {
    const first = h.oscillators.length;
    h.audio[method](4, 100);
    const voices = h.oscillators.slice(first);
    assert.ok(voices.length > 0);
    assert.ok(Math.max(...voices.map(n => n.stopTime)) <= (method === 'playGameEnd' ? 0.76 : 0.4));
    for (const voice of voices) {
      let target = voice.target;
      while (target && target !== h.gains[0]) target = target.target;
      assert.equal(target, h.gains[0]);
      voice.onended();
      assert.equal(voice.disconnected, true);
    }
    assert.equal(h.audio.getActiveNodeCount(), 0);
  }
  assert.equal(h.contexts(), 1);
});

test('mute stops active feedback and prevents queued cues; missing Web Audio stays harmless', () => {
  const h = harness();
  h.audio.init(); h.audio.playCorrect();
  h.audio.setEnabled(false);
  assert.equal(h.gains[0].gain.value, 0);
  const before = h.oscillators.length;
  h.audio.playWrong(); h.audio.playNearMiss(); h.audio.playGameEnd();
  assert.equal(h.oscillators.length, before);
  h.audio.setEnabled(true); h.audio.playCorrect();
  assert.ok(h.oscillators.length > before);
  const unsupported = harness(false).audio;
  assert.doesNotThrow(() => {
    unsupported.init(); unsupported.playCorrect(); unsupported.playWrong(); unsupported.playGameEnd();
  });
});

test('frequent taps stay quiet, brief and tonal, and respect mute', () => {
  const h = harness();
  for (const method of ['playInterfaceClick', 'playSubmitClick']) {
    const first = h.oscillators.length;
    h.audio[method]();
    const voices = h.oscillators.slice(first);
    assert.equal(voices.length, 1, 'one cue per tap, without layered noise');
    const voice = voices[0];
    assert.equal(voice.type, 'sine');
    assert.ok(voice.frequency.value >= 250 && voice.frequency.value <= 450);
    assert.ok(voice.stopTime - voice.startTime <= 0.07);
    const envelope = voice.target.gain.ramps;
    const peak = Math.max(...envelope.map(ramp => ramp.value));
    assert.ok(peak >= 0.02 && peak <= 0.04, 'audible tap, quieter than answer feedback');
    assert.ok(envelope[0].time > voice.startTime, 'smooth attack instead of an abrupt onset');
    voice.onended();
    assert.equal(h.audio.getActiveNodeCount(), 0);
  }
  h.audio.setEnabled(false);
  const before = h.oscillators.length;
  h.audio.playInterfaceClick(); h.audio.playSubmitClick();
  assert.equal(h.oscillators.length, before);
  assert.equal(h.contexts(), 1);
});

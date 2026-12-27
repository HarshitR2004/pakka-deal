let context: AudioContext | undefined;

/** Two quick, quiet notes, like a coin on a counter. Browsers allow it once the player has pressed a button. */
export function playCoin() {
  context ??= new AudioContext();
  const { currentTime: now, destination } = context;
  [
    { pitch: 988, at: 0, length: 0.09 },
    { pitch: 1319, at: 0.08, length: 0.4 },
  ].forEach(({ pitch, at, length }) => {
    const note = new OscillatorNode(context!, { type: "triangle", frequency: pitch });
    const volume = new GainNode(context!, { gain: 0.12 });
    volume.gain.setValueAtTime(0.12, now + at);
    volume.gain.exponentialRampToValueAtTime(0.001, now + at + length);
    note.connect(volume).connect(destination);
    note.start(now + at);
    note.stop(now + at + length);
  });
}

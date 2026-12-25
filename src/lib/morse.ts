// Each branch lists its letters in order from the star outward.
// Coordinates use the coin radius (100) as the scale, with y increasing down.
type Point = [number, number];
type Branch = [string, "." | "-", ...[string, Point, Point][]];

const branches: Branch[] = [
  ["", ".", ["E", [-21,-35], [-21,-46]], ["I", [-39,-35], [-39,-46]], ["S", [-57,-35], [-57,-46]], ["H", [-73,-35], [-72,-46]]],
  ["S", "-", ["V", [-57,-13], [-66,-13]]],
  ["I", "-", ["U", [-39,-13], [-48,-13]]],
  ["U", ".", ["F", [-49,10], [-49,1]]],
  ["E", "-", ["A", [-21,-13], [-11,-13]], ["W", [-21,32], [-11,32]], ["J", [-21,72], [-11,72]]],
  ["A", ".", ["R", [-31,17], [-31,8]], ["L", [-66,17], [-66,8]]],
  ["W", ".", ["P", [-47,50], [-47,41]]],
  ["", "-", ["T", [34,-35], [30,-46]], ["M", [54,-35], [50,-46]], ["O", [73,-35], [69,-46]]],
  ["M", ".", ["G", [61,-14], [51,-14]], ["Z", [61,-1], [72,-5]]],
  ["G", "-", ["Q", [81,-14], [78,-24]]],
  ["T", ".", ["N", [41,17], [31,17]], ["D", [41,40], [31,40]], ["B", [41,64], [31,64]]],
  ["N", "-", ["K", [61,17], [61,7]], ["Y", [79,17], [79,7]]],
  ["K", ".", ["C", [65,31], [74,31]]],
  ["D", "-", ["X", [59,40], [55,31]]],
];

export const letters: Record<string, { code: string; node: Point; label: Point }> = {
  "": { code: "", node: [0,-35], label: [0,-35] },
};

for (const [parent, signal, ...steps] of branches) {
  let code = letters[parent].code;
  for (const [letter, node, label] of steps) {
    code += signal;
    letters[letter] = { code, node, label };
  }
}

export const alphabet = Object.keys(letters).filter(Boolean).sort();

export function playSignal(ctx: AudioContext, code: string) {
  void ctx.resume();
  const tone = ctx.createOscillator();
  const gain = ctx.createGain();
  tone.frequency.value = 650;
  tone.connect(gain).connect(ctx.destination);
  let time = ctx.currentTime;
  for (const signal of code) {
    const end = time + (signal === "." ? 0.12 : 0.36);
    gain.gain.setValueAtTime(0, time);
    gain.gain.linearRampToValueAtTime(0.12, time + 0.005);
    gain.gain.setValueAtTime(0.12, end - 0.005);
    gain.gain.linearRampToValueAtTime(0, end);
    time = end + 0.12;
  }
  tone.start();
  tone.stop(time - 0.12);
  return tone;
}


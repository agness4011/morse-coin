import { letters } from "./morse";

export const order = "KMURESNAPTLWI.JZ=FOY,VG5/Q92H38B?47C1D60X";
export const codes: Record<string, string> = {
  ...Object.fromEntries(Object.entries(letters).map(([key, entry]) => [key, entry.code])),
  ".": ".-.-.-", ",": "--..--", "=": "-...-", "/": "-..-.", "?": "..--..",
  0: "-----", 1: ".----", 2: "..---", 3: "...--", 4: "....-",
  5: ".....", 6: "-....", 7: "--...", 8: "---..", 9: "----.",
};

export const defaults = {
  speed: 20, effective: 10, frequency: 650, volume: 40, spacing: 0,
  length: 5, groups: 5,
};
export type Settings = typeof defaults;
export const limits = {
  speed: [5, 50, 1, "lesson.speed", "WPM"],
  effective: [3, 50, 1, "lesson.effective", "WPM"],
  frequency: [300, 1000, 10, "lesson.pitch", "Hz"],
  volume: [0, 100, 1, "lesson.volume", "%"],
  spacing: [0, 3, 0.1, "lesson.delay", "lesson.seconds"],
  length: [2, 10, 1, "lesson.groupSize", "lesson.charactersUnit"],
  groups: [1, 20, 1, "lesson.groupCount", "lesson.groups"],
} as const;

export function practice(level: number, settings: Settings) {
  const pool = order.slice(0,level+1);
  const chars = Array.from({length: settings.length * settings.groups},
    () => pool[Math.floor(Math.random()*pool.length)]);
  // Include the new character even in a short session.
  chars[Math.floor(Math.random()*chars.length)] = pool[level];
  if (level === 1 && !chars.includes("K")) chars[0] = "K";
  return Array.from({length: settings.groups}, (_,i) =>
    chars.slice(i*settings.length,(i+1)*settings.length).join("")).join(" ");
}

export function timeline(text: string, s: Settings) {
  const dot = 1.2 / s.speed;
  // PARIS has 31 fixed signal units and 19 adjustable spacing units.
  const gap = (60 / Math.min(s.speed,s.effective) - 31*dot) / 19;
  let time = 0;
  const pulses: [number,number][] = [];
  for (const [i,char] of Array.from(text).entries()) {
    if (char === " ") continue;
    if (i) time += text[i-1] === " " ? gap*7 + s.spacing : gap*3;
    for (const [j,signal] of Array.from(codes[char]).entries()) {
      if (j) time += dot;
      const end = time + (signal === "." ? dot : 3*dot);
      pulses.push([time,end]);
      time = end;
    }
  }
  return {pulses,duration: time};
}

export function schedule(ctx: AudioContext, text: string, s: Settings) {
  const {pulses,duration} = timeline(text,s);
  const tone = ctx.createOscillator();
  const gain = ctx.createGain();
  tone.frequency.value = s.frequency;
  tone.connect(gain).connect(ctx.destination);
  const start = ctx.currentTime + 0.08;
  gain.gain.value = 0;
  for (const [from,to] of pulses) {
    gain.gain.setValueAtTime(0,start+from);
    gain.gain.linearRampToValueAtTime(s.volume*0.003,start+from+0.004);
    gain.gain.setValueAtTime(s.volume*0.003,start+to-0.004);
    gain.gain.linearRampToValueAtTime(0,start+to);
  }
  tone.start(start);
  tone.stop(start+duration);
  return {tone,start,duration};
}

// Align insertions and omissions so one missed letter doesn't shift every later answer.
export function grade(target: string, input: string) {
  const a = target.replace(/\s/g,"");
  const b = input.toUpperCase().replace(/\s/g,"");
  const cost = Array.from({length:a.length+1},(_,i) =>
    Array.from({length:b.length+1},(_,j) => i+j));
  for (let i=1;i<=a.length;i++) {
    for (let j=1;j<=b.length;j++) {
      cost[i][j] = Math.min(cost[i-1][j]+1,cost[i][j-1]+1,
        cost[i-1][j-1]+Number(a[i-1]!==b[j-1]));
    }
  }
  const pairs: [string,string][] = [];
  let i=a.length, j=b.length;
  while (i || j) {
    if (i && j && cost[i][j] === cost[i-1][j-1]+Number(a[i-1]!==b[j-1])) {
      pairs.push([a[--i],b[--j]]);
    } else if (i && cost[i][j] === cost[i-1][j]+1) {
      pairs.push([a[--i],""]);
    } else {
      pairs.push(["",b[--j]]);
    }
  }
  const errors = cost[a.length][b.length];
  return {pairs:pairs.reverse(), errors, score: Math.max(0,Math.floor(100*(a.length-errors)/a.length))};
}

import { alphabet, letters } from "@/lib/morse";

let base: HTMLCanvasElement | undefined;
let recordBase: HTMLCanvasElement | undefined;
function brushedBrass(record: boolean) {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 1200;
  const c = canvas.getContext("2d")!;
  c.scale(6, 6);
  c.translate(100, 100);
  const brass = c.createLinearGradient(-70, -70, 70, 70);
  const colors = record ? ["#514433","#ae9569","#685236","#a78d62","#473827"] :
    ["#79501b","#e6bf65","#a97827","#d4a344","#694418"];
  colors.forEach((color,i) =>
    brass.addColorStop(i / 4, color));
  c.fillStyle = brass;
  c.fillRect(-100,-100,200,200);
  const patina = c.createRadialGradient(0,0,50,0,0,96);
  patina.addColorStop(0,"#25160920");
  patina.addColorStop(1,"#180e06de");
  c.fillStyle = patina;
  c.fillRect(-100,-100,200,200);

  const pixels = c.getImageData(0,0,1200,1200);
  let seed = 47;
  for (let i = 0; i < pixels.data.length; i += 4) {
    seed = (seed * 16807) % 2147483647;
    const noise = (seed / 2147483647 - 0.5) * 42;
    for (let j = i; j < i+3; j++) pixels.data[j] += noise;
  }
  c.putImageData(pixels,0,0);

  for(let i=0;i<16000;i++){
    seed=seed*16807%2147483647;
    const x=seed%220-120;
    seed=seed*16807%2147483647;
    c.fillStyle=i%2?"#ffecb721":"#24160924";
    c.fillRect(x,(seed%20000)/100-100,seed%23,.13);
  }
  return canvas;
}

export function drawFace(selected: string | null, learned: string) {
  const canvas=document.createElement("canvas");
  canvas.width=canvas.height=1200;
  const c=canvas.getContext("2d")!;
  const background = selected === null ? (recordBase ??= brushedBrass(true)) : (base ??= brushedBrass(false));
  c.drawImage(background,0,0);
  c.scale(6,6);
  c.translate(100,100);
  const gold = c.createLinearGradient(-80,-80,80,80);
  ["#b89150","#fff1c1","#d3b579","#fae6b7","#b09057"].forEach((color,i) =>
    gold.addColorStop(i / 4,color));
  c.strokeStyle = c.fillStyle = gold;
  c.lineCap = "round";
  c.textAlign = "center";
  c.textBaseline = "middle";
  c.shadowColor = "#100a04";
  c.shadowBlur = 10;
  c.shadowOffsetY = 7;
  function circle(x: number,y: number,r: number,fill = true) {
    c.beginPath();
    c.arc(x,y,r,0,2*Math.PI);
    if (fill) c.fill();
    else c.stroke();
  }
  c.lineWidth = 0.8;
  circle(0,0,91,false);
  for (let i=0; i<120; i++) {
    const a = i*Math.PI/60;
    circle(94*Math.cos(a),94*Math.sin(a),0.72);
  }
  c.font = "700 8px 'Space Grotesk Variable', sans-serif";
  c.fillText("R E C E I V E   S I D E",0,-65);
  c.font = "bold 6px sans-serif";
  c.fillText("•   −   •",0,81);
  const code = selected ? letters[selected].code : "";
  for (const key of alphabet) {
    const { node: [x,y], code: path } = letters[key];
    const [px,py] = Object.values(letters).find(l => l.code === path.slice(0,-1))!.node;
    c.strokeStyle = c.fillStyle = code.startsWith(path) ? "#fffbd4" : gold;
    c.lineWidth = 1.2;
    c.beginPath();
    c.moveTo(px,py);
    if (key === "G" || key === "N" || key === "C") c.lineTo(x,py);
    else c.lineTo(px,y);
    c.lineTo(x,y);
    c.stroke();
    if (path.endsWith(".")) circle(x,y,1.95);
    else {
      c.lineWidth = 3.6;
      c.beginPath();
      c.moveTo(x,y);
      c.lineTo(x === px ? x : x-8, x === px ? y-8 : y);
      c.stroke();
    }
  }
  c.fillStyle = gold;
  c.font = "bold 17px sans-serif";
  c.fillText("★",0,-34);
  c.font = '700 12px "Space Grotesk Variable", sans-serif';
  for (const key of alphabet) {
    if (selected === null && !learned.includes(key)) continue;
    const [x,y] = letters[key].label;
    c.fillStyle = gold;
    if (selected !== null && (learned.includes(key) || key === selected)) {
      c.fillStyle = key===selected ? "#fff4ce" : gold;
      circle(x,y,7.6);
      c.fillStyle = "#34200e";
    }
    if (key === selected) {
      c.lineWidth = 0.85;
      c.strokeStyle = "#fffbd4";
      circle(x,y,8.5,false);
    }
    c.fillText(key,x,y+0.6);
  }
  return canvas;
}

import { existsSync, readFileSync, readdirSync, realpathSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";

const read = path => readFileSync(path,"utf8").trim();
const seen = new Set();
const notices = new Map();

function collect(name,from) {
  let dir=from;
  while(!existsSync(join(dir,"node_modules",name,"package.json"))) {
    if(dir===resolve(".") || dirname(dir)===dir) return;
    dir=dirname(dir);
  }
  const root=realpathSync(join(dir,"node_modules",name));
  const pkg=JSON.parse(read(join(root,"package.json")));
  const label=pkg.name+"@"+pkg.version;
  if(seen.has(label)) return;
  seen.add(label);
  const files=readdirSync(root,{withFileTypes:true})
    .filter(f=>f.isFile() && /^(licen[sc]e|copying|notice)(\.(txt|md))?$/i.test(f.name))
    .map(f=>read(join(root,f.name)));
  if(name==="@react-three/fiber" && !files.length) files.push(read("scripts/react-three-fiber-LICENSE.txt"));
  const text=files.join("\n\n") || [pkg.license,"https://www.npmjs.com/package/"+pkg.name+"/v/"+pkg.version].join("\n");
  if(!notices.has(text)) notices.set(text,[]);
  notices.get(text).push(label);
  for(const dep of Object.keys(pkg.dependencies??{}).sort()) collect(dep,root);
}

for(const name of Object.keys(JSON.parse(read("package.json")).dependencies).sort()) collect(name,resolve("."));
const ofl=read("node_modules/@fontsource-variable/space-grotesk/LICENSE");
const sections=["Paperlogy 1.000 (WOFF2)\nCopyright © 2024 PT&"+ofl.slice(ofl.indexOf("\n"))];
for(const [text,packages] of notices) sections.push(packages.sort().join("\n")+"\n\n"+text);
writeFileSync("public/third-party-notices.txt",sections.join("\n\n"+"=".repeat(72)+"\n\n")+"\n");
console.log(seen.size,"packages");

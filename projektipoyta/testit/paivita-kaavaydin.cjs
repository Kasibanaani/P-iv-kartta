// Tuota selaimelle Kaikin DOMittoman moottorin kaavojen riippuvuussulkeuma.
// Kehityskomennon riippuvuudet: acorn ja eslint-scope. Appi ei tarvitse niitä.
const {readFileSync,writeFileSync}=require("node:fs");
const path=require("node:path");
const {parse}=require("acorn");
const {analyze}=require("eslint-scope");
const root=path.join(__dirname,"../..");
const upstream=readFileSync(path.join(root,"kaikki/index.html"),"utf8").split('<script id="engine">')[1].split("</script>")[0];
const tree=parse(upstream,{ecmaVersion:"latest",ranges:true});
const globals=analyze(tree,{ecmaVersion:2024,optimistic:true}).globalScope;
const definitions=new Map();
for(const variable of globals.variables){
  const declaration=variable.defs.find(def=>def.type==="Variable"||def.type==="FunctionName");
  if(declaration) definitions.set(variable.name,declaration.parent||declaration.node);
}
const references=[...globals.through,...globals.variables.flatMap(variable=>variable.references)];
const selected=new Set();
function include(name){
  const declaration=definitions.get(name);
  if(!declaration||selected.has(declaration)) return;
  selected.add(declaration);
  for(const ref of references){
    const id=ref.identifier;
    if(id.start>=declaration.start&&id.end<=declaration.end) include(id.name);
  }
}
["KAAVA","MUUTTUJA","VAULT"].forEach(include);
let body=[...selected].sort((a,b)=>a.start-b.start).map(part=>upstream.slice(part.start,part.end)).join("\n\n");
function adapter(anchor,replacement){
  if(body.split(anchor).length!==2) throw Error("Kaikin kaavaytimen kohta muuttui: "+anchor);
  body=body.replace(anchor,replacement);
}
adapter("    function evaluate(ast,note){\n", "    function evaluate(ast,note){\n"+
  "      var supplied=opts?.lookup?.(ast,note,function(part){return evaluate(part,note);});\n"+
  "      if(supplied!==undefined)return supplied;\n");
adapter("      run:function(source,note,rows){", "      points:function(source,note){return safe(function(){\n"+
  "        var value=evaluate(parse(source),note);\n"+
  "        return anySeries(value)?readSeries(value).map(function(point){return {at:point.when,value:observationValue(point)};}):value;\n"+
  "      });},\n      run:function(source,note,rows){");
adapter("  return {create:create,fields:fields,", "  return {create:create,parse:parse,key:key,fields:fields,");
const output="// Tuotettu Kaikki-apin engine-lohkosta. Päivitys: testit/paivita-kaavaydin.cjs.\n"+
  "globalThis.PROS_KAAVA=(function(){\n"+body+"\nreturn {KAAVA,MUUTTUJA,VAULT};\n})();\n";
const outputPath=path.join(__dirname,"../kaava-ydin.js");
if(process.argv.includes("--check")){
  if(readFileSync(outputPath,"utf8")!==output) throw Error("Kaikin kaavaydin ja Projektipöydän kooste eroavat.");
}else writeFileSync(outputPath,output);

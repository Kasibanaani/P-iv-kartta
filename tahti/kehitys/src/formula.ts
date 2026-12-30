// A small, bounded arithmetic language. References resolve only to the meter's own inputs.
type Value = number | undefined
export type RowColumn={group:string,values:Value[]}
type Scope = {values:Record<string,Value>,columns?:Record<string,RowColumn>,reduced:Map<Expression,Value>}
type Expression = (refs:Scope)=>Value
const lex = /\s+|\d+(?:[.,]\d+)?|[.,]\d+|[A-ZÅÄÖ_][A-ZÅÄÖ_0-9]*|<=|>=|<>|!=|==|[()+*/^;=<>-]/gy
const precedence:Record<string,number>={'=':1,'==':1,'!=':1,'<>':1,'>':1,'<':1,'>=':1,'<=':1,'+':2,'-':2,'*':3,'/':3,'^':4}
function finite(x:number){
  if(!Number.isFinite(x))throw Error('Tulos on laskenta-alueen ulkopuolella.')
  return x
}
function arithmetic(op:string,a:Value,b:Value):Value{
  if(a==null||b==null)return
  switch(op){
    case '+':return finite(a+b)
    case '-':return finite(a-b)
    case '*':return finite(a*b)
    case '/':if(!b)throw Error('Nollalla ei voi jakaa.');return finite(a/b)
    case '^':return finite(a**b)
    case '==':case '=':return +(a===b)
    case '<>':case '!=':return +(a!==b)
    case '<':return +(a<b)
    case '<=':return +(a<=b)
    case '>':return +(a>b)
    case '>=':return +(a>=b)
  }
}
// A reducer with one expression can map it over the original aligned rows.
// A nested reducer is already scalar and must not be repeated for each outer row.
function reduceRows(fn:string,arg:Expression,names:string[],refs:Scope):Value{
  if(refs.reduced.has(arg))return refs.reduced.get(arg)
  const columns=names.filter(name=>refs.columns?.[name]).map(name=>({name,...refs.columns![name]}))
  if(!columns.length)return arg(refs)
  const [first]=columns
  if(columns.some(c=>c.group!==first.group))throw Error('Käytä rivikohtaisessa laskussa saman kortin ja päivän tietoja. Laske eri korttien summat erikseen.')
  const child={...refs,values:{...refs.values}}
  let count=0,total=0
  for(let i=0;i<first.values.length;i++){
    for(const c of columns)child.values[c.name]=c.values[i]
    const value=arg(child)
    if(value==null)continue
    if(fn==='MAX')total=count?Math.max(total,value):value
    else if(fn==='MIN')total=count?Math.min(total,value):value
    else total+=value
    count++
  }
  const value=count?finite(fn==='KA'?total/count:total):undefined
  refs.reduced.set(arg,value)
  return value
}
function call(name:string,args:Expression[],inner:Set<string>,outer:Set<string>):Expression{
  const alias:Record<string,string>={SUURIN:'MAX',MAKSIMI:'MAX',PIENIN:'MIN',MINIMI:'MIN',IF:'JOS',SUM:'SUMMA',AVG:'KA',KESKIARVO:'KA',ABS:'ITSEISARVO',ROUND:'PYÖRISTÄ',CLAMP:'RAJAA',COALESCE:'JOSPUUTTUU'}
  const fn=alias[name]??name
  const arity:Record<string,number[]>={JOS:[3,3],MIN:[1,60],MAX:[1,60],KA:[1,60],SUMMA:[1,60],ITSEISARVO:[1,1],PYÖRISTÄ:[1,2],RAJAA:[3,3],JOSPUUTTUU:[2,2]}
  if(!Object.hasOwn(arity,fn))throw Error('Tuntematon funktio '+name+'.')
  const [min,max]=arity[fn]
  if(args.length<min||args.length>max)throw Error('Tarkista funktion '+name+' arvot. Erota ne puolipisteellä.')
  if(args.length===1&&['SUMMA','KA','MIN','MAX'].includes(fn)){
    const names=[...inner]
    return refs=>reduceRows(fn,args[0],names,refs)
  }
  for(const name of inner)outer.add(name)
  return refs=>{
    if(fn==='JOS'){
      const test=args[0](refs)
      return test==null?undefined:args[test?1:2](refs)
    }
    if(fn==='JOSPUUTTUU')return args[0](refs)??args[1](refs)
    const result=args.map(a=>a(refs))
    if(result.some(x=>x==null))return
    const values=result as number[],[a,b,c]=values
    switch(fn){
      case 'MIN':return Math.min(...values)
      case 'MAX':return Math.max(...values)
      case 'KA':return finite(values.reduce((acc,x)=>acc+x,0)/values.length)
      case 'SUMMA':return finite(values.reduce((acc,x)=>acc+x,0))
      case 'PYÖRISTÄ':return Number(a.toFixed(Math.max(0,Math.min(8,Math.trunc(b??0)))))
      case 'ITSEISARVO':return Math.abs(a)
      case 'RAJAA':if(b>c)throw Error('Alarajan on oltava enintään ylärajan suuruinen.');return Math.max(b,Math.min(a,c))
    }
  }
}
export function parseFormula(formula:string,variables:string[]){
  if(formula.length>500)throw Error('Kaavan enimmäispituus on 500 merkkiä.')
  const text=formula.trim().toUpperCase().replace(/^=/,'').replaceAll('×','*').replaceAll('÷','/').replaceAll('−','-')
  const tokens:string[]=[]
  for(let i=0;i<text.length;){
    lex.lastIndex=i
    const part=lex.exec(text)?.[0]
    if(!part)throw Error('Tarkista merkki kohdassa '+(i+1)+'.')
    i+=part.length
    if(part.trim())tokens.push(part)
  }
  if(!tokens.length)throw Error('Kirjoita kaava tai lisää muuttuja.')
  let index=0
  const used=new Set<string>()
  let free=new Set<string>()
  const peek=():string=>tokens[index]
  function close(){
    if(tokens[index++]!==')')throw Error('Tarkista sulkeet ja käytä arvojen välissä puolipistettä.')
  }
  function parse(min=1,depth=0):Expression{
    if(depth>32)throw Error('Kaavassa on liikaa sisäkkäisiä lausekkeita.')
    const token=tokens[index++]
    if(!token)throw Error('Kaava on kesken.')
    let e:Expression
    if(token==='('){
      e=parse(1,depth+1);close()
    }else if(token==='+'||token==='-'){
      const v=parse(4,depth+1)
      e=refs=>arithmetic(token,0,v(refs))
    }else if(/^[0-9.,]/.test(token)){
      const n=finite(Number(token.replace(',','.')))
      e=()=>n
    }else if(peek()==='('){
      index++
      const outer=free
      free=new Set()
      const args=[parse(1,depth+1)]
      while(peek()===';'){index++;args.push(parse(1,depth+1))}
      close()
      e=call(token,args,free,outer);free=outer
    }else if(variables.includes(token)){
      used.add(token);free.add(token);e=refs=>refs.values[token]
    }else throw Error('Tarkista viittaus tai merkki ”'+token+'”.')
    while(precedence[peek()]>=min){
      const op=tokens[index++]
      const left=e,right=parse(precedence[op]+(op==='^'?0:1),depth+1)
      e=refs=>arithmetic(op,left(refs),right(refs))
    }
    return e
  }
  const expression=parse()
  if(index!==tokens.length)throw Error('Tarkista laskumerkki ennen kohtaa ”'+peek()+'”.')
  return {evaluate:(values:Record<string,Value>,columns?:Record<string,RowColumn>)=>expression({values,columns,reduced:new Map()}),used}
}

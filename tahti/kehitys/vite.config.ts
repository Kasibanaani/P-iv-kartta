import {defineConfig} from 'vite'
import react from '@vitejs/plugin-react'
import {viteSingleFile} from 'vite-plugin-singlefile'
import type {Plugin} from 'postcss'

// Generate neutral variants for fixed UI colours at build time. Keep the
// original fallback, opacity and cascade. Card and chart colours come from
// data at runtime, and the swatches in theme.css must always show real hues.
const neutral:Plugin={
  postcssPlugin:'tahti-neutral',
  Once(root,{rule,decl}){
    if(root.source?.input.file?.endsWith('theme.css'))return
    const palette:Record<string,string>={}
    root.walkDecls(decl=>{
      decl.value=decl.value.replace(/#([\da-f]{2})([\da-f]{2})([\da-f]{2})([\da-f]{2})?\b/gi,
        (hex,r,g,b,alpha='')=>{
          if(r===g&&g===b)return hex
          const value=Math.round(.2126*parseInt(r,16)+.7152*parseInt(g,16)+.0722*parseInt(b,16))
          const gray=value.toString(16).padStart(2,'0')
          const key='--gray-'+gray+alpha
          palette[key]='#'+gray.repeat(3)+alpha
          return `var(${key},${hex})`
        })
    })
    const overrides=rule({selector:':root[data-theme=variton]',source:root.source})
    for(const [prop,value] of Object.entries(palette))overrides.append(decl({prop,value,source:root.source}))
    if(overrides.nodes.length)root.append(overrides)
  }
}
export default defineConfig({
  plugins:[react(),viteSingleFile()],
  css:{postcss:{plugins:[neutral]}},
  build:{target:'es2022'}
})

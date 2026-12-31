import React, { createContext, useContext, useState, useEffect } from 'react'
import {
  ChevronDown,
  ChevronRight,
  MousePointerClick,
  PanelBottom,
  Type,
  Image,
  Box,
  Shapes,
  Smile,
  SquareDashed,
  Check,
} from 'lucide-react'
export const Editor = createContext(null)
export const useEditor = () => useContext(Editor)
export const glyphs = {
  button: MousePointerClick,
  text: Type,
  image: Image,
  box: SquareDashed,
  bar: PanelBottom,
  shape: Shapes,
  tab: Box,
  icon: Smile,
}
export function Btn({
  i: I,
  label,
  children,
  className = '',
  size = 18,
  ...rest
}) {
  return (
    <button
      type="button"
      className={'btn ' + className}
      title={label}
      aria-label={label}
      {...rest}
    >
      {I && <I size={size} />}
      {children}
    </button>
  )
}
export function Row({ title, children }) {
  return (
    <div className="row">
      <span className="muted">{title}</span>
      {children}
    </div>
  )
}
export function Field({
  label,
  value,
  onChange,
  min = -10000,
  max = 10000,
  step = 1,
  unit,
  disabled = false,
}) {
  const [edit, set] = useState(null)
  return (
    <label className="field">
      {label}
      <input
        type="number"
        disabled={disabled}
        aria-label={typeof label === 'string' ? label : undefined}
        min={min}
        max={max}
        step={step}
        value={edit ?? value ?? 0}
        onChange={(ev) => {
          set(ev.target.value)
          if (
            ev.target.value !== '' &&
            ev.target.valueAsNumber >= min &&
            ev.target.valueAsNumber <= max
          )
            onChange(ev.target.valueAsNumber)
        }}
        onKeyDown={(ev) => {
          if (ev.key === 'Enter') ev.target.blur()
        }}
        onBlur={() => set(null)}
      />
      {unit}
    </label>
  )
}
export function Range({
  title,
  value,
  min = 0,
  max = 100,
  step = 1,
  onChange,
  unit,
}) {
  return (
    <div className="range">
      <span>{title}</span>
      <input
        aria-label={title}
        type="range"
        min={min}
        max={max}
        step={step}
        value={value ?? 0}
        onChange={(ev) => onChange(+ev.target.value)}
      />
      <Field unit={unit} {...{ value, min, max, onChange, step }} />
    </div>
  )
}
export function Color({ color, onChange }) {
  const [val, set] = useState(null)
  return (
    <label className="field color">
      <input
        aria-label="Valitse väri"
        type="color"
        value={color.slice(0, 7)}
        onChange={(ev) => onChange(ev.target.value)}
      />
      <input
        aria-label="Värikoodi"
        value={val ?? color.slice(1, 7).toUpperCase()}
        onChange={(ev) => {
          const s = ev.target.value.replace('#', '')
          set(s)
          if (/^[a-f0-9]{6}$/i.test(s)) onChange('#' + s)
        }}
        onBlur={() => set(null)}
        onKeyDown={(ev) => {
          if (ev.key === 'Enter') ev.target.blur()
        }}
      />
    </label>
  )
}
export function Options({ value, options, onChange, label }) {
  return (
    <div className="options">
      <select
        aria-label={label}
        value={value}
        onChange={(ev) => onChange(ev.target.value)}
      >
        {Object.entries(options).map(([v, name]) => (
          <option key={v} value={v}>
            {name}
          </option>
        ))}
      </select>
      <ChevronDown size={14} />
    </div>
  )
}
export function Section({ name, children, tools, fold = false }) {
  const [shut, set] = useState(false)
  return (
    <section>
      <div className="sectionTitle">
        {fold ? (
          <button onClick={() => set(!shut)}>
            {name}
            {shut ? <ChevronRight /> : <ChevronDown />}
          </button>
        ) : (
          name
        )}
        {tools}
      </div>
      {!shut && children}
    </section>
  )
}
export function Toggle({ label, value, onChange }) {
  return (
    <button className="toggle" onClick={() => onChange(!value)}>
      <span className={value ? 'checked' : ''}>
        {value && <Check size={13} />}
      </span>
      {label}
    </button>
  )
}
export function useMedia(query) {
  const [yes, set] = useState(() => matchMedia(query).matches)
  useEffect(() => {
    const q = matchMedia(query)
    const f = () => set(q.matches)
    q.addEventListener('change', f)
    return () => q.removeEventListener('change', f)
  }, [query])
  return yes
}

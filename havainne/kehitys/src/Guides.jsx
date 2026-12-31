import React from 'react'
import { clamp } from './model'

export default function Guides({ gesture, scale, viewport }) {
  const { update: r, origin, lines, spaces, matches, aspect } = gesture
  const x = origin.x + r.x,
    y = origin.y + r.y
  const px = 1 / scale
  const widthMatch = matches.some((m) => m.w),
    heightMatch = matches.some((m) => m.h)
  const relation = matches.some((m) => m.w && m.h)
    ? 'Sama koko'
    : widthMatch && heightMatch
      ? 'Sama leveys ja korkeus'
      : widthMatch
        ? 'Sama leveys'
        : heightMatch
          ? 'Sama korkeus'
          : ''
  const title = [aspect, relation].filter(Boolean).join(' · ')
  const hudY = y > 55 * px ? y - 35 * px : y + r.h + 32 * px
  const info = (left, top, text, cls = '') => (
    <div
      className={'measure ' + cls}
      style={{
        left,
        top,
        transform: 'translate(-50%, -50%) scale(' + px + ')',
      }}
    >
      {text}
    </div>
  )
  return (
    <div aria-hidden className="guides">
      {lines.map(({ pos, at, mark }, i) => {
        const vertical = pos === 'x',
          p = at + origin[pos]
        return (
          <div
            key={i}
            className={'axis ' + (vertical ? 'vx' : 'hy')}
            style={vertical ? { left: p, width: px } : { top: p, height: px }}
          >
            {mark &&
              info(
                vertical
                  ? 0
                  : 'calc(22px * ' +
                      px +
                      ' + env(safe-area-inset-left) * ' +
                      px +
                      ')',
                vertical
                  ? 'calc(23px * ' +
                      px +
                      ' + env(safe-area-inset-top) * ' +
                      px +
                      ')'
                  : 0,
                mark,
                'fraction',
              )}
          </div>
        )
      })}
      {matches.map(({ peer, w, h }) => (
        <div
          key={peer.id}
          className={
            'equal ' + (w ? 'equalWidth ' : '') + (h ? 'equalHeight' : '')
          }
          style={{
            left: origin.x + peer.x,
            top: origin.y + peer.y,
            width: peer.w,
            height: peer.h,
            borderWidth: 1.75 * px,
          }}
        />
      ))}
      {spaces.map(({ pos, distance, pairs }) =>
        pairs.map(([a, b], i) => {
          const horizontal = pos === 'x'
          return (
            <div
              key={pos + i}
              className={'gapLine ' + (horizontal ? 'hy' : 'vx')}
              style={
                horizontal
                  ? {
                      top: y + r.h / 2,
                      left: origin.x + a,
                      width: b - a,
                      height: px,
                    }
                  : {
                      left: x + r.w / 2,
                      top: origin.y + a,
                      height: b - a,
                      width: px,
                    }
              }
            >
              {info(
                horizontal ? '50%' : 0,
                horizontal ? 0 : '50%',
                Math.round(distance),
                'gapLabel',
              )}
            </div>
          )
        }),
      )}
      {aspect && (
        <div
          className={'ratio ' + (aspect === 'Ympyrä' ? 'round' : '')}
          style={{
            left: x,
            top: y,
            width: r.w,
            height: r.h,
            borderWidth: 2 * px,
          }}
        />
      )}
      {info(
        clamp(x + r.w / 2, 91 * px, viewport.w - 91 * px),
        clamp(hudY, 28 * px, viewport.h - 28 * px),
        <>
          {title && <strong>{title}</strong>}
          <span>
            {Math.round(r.w)} × {Math.round(r.h)}
          </span>
        </>,
        'dimensions',
      )}
    </div>
  )
}

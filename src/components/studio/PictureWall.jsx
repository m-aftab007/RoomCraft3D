// The wall of the Image Studio: the chosen picture hangs in a frame under a
// picture lamp, and the others hang small below it. The whole wall turns a
// little with the mouse, so the frame has real depth. All of that is CSS
// (pictureWall.css), nothing here needs Three.js.
//
//   picture    the one in the large frame, or null
//   pictures   all of them
//   busy       { said, step, count } while one is being drawn
//   onChoose   called with the id of a small one

import { useRef } from 'react'
import Sketch from './Sketch.jsx'
import './pictureWall.css'

const steps = {
  draw: () => 'Drawing',
  send: () => 'Asking a free page on Hugging Face',
  line: (count) => (count > 0 ? `Waiting for a graphics card, ${count} before you` : 'Waiting for a graphics card'),
  build: () => 'Drawing',
  fetch: (count) => (count > 0 ? `Fetching the picture, ${count}%` : 'Fetching the picture'),
}

const PictureWall = ({ picture, pictures, busy, onChoose }) => {
  const room = useRef(null)
  const turn = ({ clientX, clientY, currentTarget, pointerType }) => {
    if (pointerType !== 'mouse') return
    const { left, top, width, height } = currentTarget.getBoundingClientRect()
    room.current.style.setProperty('--x', ((clientX - left) / width - 0.5).toFixed(3))
    room.current.style.setProperty('--y', ((clientY - top) / height - 0.5).toFixed(3))
  }
  const back = () => ['--x', '--y'].forEach((name) => room.current.style.setProperty(name, 0))
  const shape = picture && !busy ? picture.width / picture.height : 1

  return (
    <div className="picture-wall" onPointerMove={turn} onPointerLeave={back}>
      <div ref={room} className={'picture-wall__room' + (busy ? ' is-busy' : picture ? ' is-lit' : '')}>
        <div className="picture-wall__paper" aria-hidden="true" />
        <div className="picture-wall__floor" aria-hidden="true" />

        <figure className="picture-frame" style={{ '--shape': shape }}>
          <div className="picture-frame__wood">
            <span className="picture-lamp" aria-hidden="true" />
            <div className="picture-frame__mat">
              {busy ? (
                <Sketch key="busy" busy />
              ) : picture ? (
                <img key={picture.id} src={picture.url} alt={picture.text || 'Your own picture'} className="picture-frame__picture" />
              ) : (
                <Sketch key="idle" />
              )}
            </div>
            <span className="picture-frame__glass" aria-hidden="true" />
          </div>
          <figcaption className="picture-plate" role={busy ? 'status' : undefined}>
            {busy ? (
              <>
                <span className="studio-dots" aria-hidden="true"><span /><span /><span /></span>
                {steps[busy.step](busy.count)}
              </>
            ) : (
              <span className="truncate">{picture ? picture.said || 'Your own picture' : 'Your first picture'}</span>
            )}
          </figcaption>
        </figure>
      </div>

      {pictures.length > 1 && (
        <ul className="picture-row studio-float thin-scroll" aria-label="Your pictures">
          {pictures.toReversed().map(({ id, url, said }) => (
            <li key={id}>
              <button type="button" aria-pressed={id === picture?.id} aria-label={said || 'Your own picture'} title={said} onClick={() => onChoose(id)} className="picture-row__one">
                <img src={url} alt="" loading="lazy" />
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}

export default PictureWall

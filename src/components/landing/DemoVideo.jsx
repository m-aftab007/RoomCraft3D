// The popup behind the hero's "Watch Demo" button: a short screen recording
// of the editor.
//
// The video file is public/demo/roomcraft3d-demo.mp4. Until it is added,
// the browser cannot play it (onError) and the popup says the demo is on its
// way instead of showing a broken player.
//
// The <video> only exists while the popup is open, so nothing is downloaded
// before someone asks for it, and closing the popup stops the playback.

import { useState } from 'react'
import Icon from '../Icon.jsx'
import Modal from '../ui/Modal.jsx'

const VIDEO = '/demo/roomcraft3d-demo.mp4'

const DemoVideo = ({ open, onClose }) => {
  const [missing, setMissing] = useState(false)

  return (
    <Modal open={open} onClose={onClose} title="RoomCraft3D in action" wide>
      {missing ? (
        // a video-sized frame, so the popup keeps its shape until the
        // video is added
        <div className="app-backdrop mt-4 flex aspect-video w-full flex-col items-center justify-center gap-3 rounded-xl border border-slate-700 text-center">
          <span className="flex h-14 w-14 items-center justify-center rounded-full bg-linear-to-r from-blue-600 to-indigo-600 text-[#fff]">
            <Icon name="play" className="h-6 w-6" />
          </span>
          <p className="font-semibold text-white">The demo video is on its way</p>
          <p className="text-sm text-slate-400">Check back soon, or start designing to try it yourself.</p>
        </div>
      ) : (
        <video
          src={VIDEO}
          poster="/brand/preview.png"
          controls
          autoPlay
          playsInline
          onError={() => setMissing(true)}
          className="mt-4 aspect-video w-full rounded-xl bg-slate-950"
        />
      )}
    </Modal>
  )
}

export default DemoVideo

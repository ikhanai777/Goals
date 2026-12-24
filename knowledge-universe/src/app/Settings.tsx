import { useState } from 'react'
import { storageUnavailable, useProgress } from '@/store/progress'
import { configuredTutor } from '@/engine/tutor/remote'
import { remember, useUi, type Quality } from '@/store/ui'
import { Dialog } from '@/ui/Dialog'
import { Segments, Toggle } from '@/ui/controls'
export function Settings() {
  const { settings, set, quality, calm } = useUi(), p = useProgress(), [sure, setSure] = useState(false), close = () => { setSure(false); set({ settings: false }) }
  return (
    <Dialog open={settings} onClose={close} label="Settings"><div className="space-y-6 overflow-y-auto p-6">
      <div className="flex items-center justify-between"><h2 className="text-2xl">Settings</h2><button className="btn btn-sm" onClick={close}>Close</button></div>
      <div><p className="mb-2">Graphics</p><Segments<Quality> label="Graphics" value={quality} onChange={v => { set({ quality: v, qualityLocked: true }); remember('quality', v) }} options={[['high', 'Full detail'], ['low', 'Light']]} /><p className="mt-2 text-sm text-muted">Light mode lowers resolution and turns off glow, for older devices and longer battery life.</p></div>
      <Toggle label="Calm motion" hint="Skips camera flights and slows movement in every scene." on={calm} onChange={v => { set({ calm: v }); remember('calm', v ? '1' : '0') }} />
      <div className="border-t border-line pt-5"><p>Your progress</p><p className="mt-1 text-sm text-muted">{storageUnavailable() ? 'This browser blocks storage, so progress lasts only until you close the page.' : configuredTutor() ? 'Saved in this browser only. When you ask the AI tutor something, your question and the page you are on go to your server and on to the AI service.' : 'Saved in this browser only. Nothing is sent anywhere.'}</p>
        <div className="mt-3 flex flex-wrap gap-2"><button className="btn btn-sm" onClick={() => { p.setFlag('tourDone', false); p.setFlag('introSeen', false); close(); location.hash = '#/' }}>Replay the opening</button>
          {sure ? <><button className="btn btn-sm border-bad!" onClick={() => { p.reset(); close() }}>Yes, delete all progress</button><button className="btn btn-sm" onClick={() => setSure(false)}>Keep it</button></> : <button className="btn btn-sm" onClick={() => setSure(true)}>Reset progress</button>}</div></div>
    </div></Dialog>
  )
}

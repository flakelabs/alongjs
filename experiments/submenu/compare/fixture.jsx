import React, { useState } from 'react'
import { createRoot } from 'react-dom/client'
import * as Menu from '@radix-ui/react-dropdown-menu'
import { safePolygon, useFloating, useHover, useInteractions } from '@floating-ui/react'
import { createSubmenuTrip } from 'alongjs/submenu'

const rows = ['Edit', 'Selection', 'View', 'Go', 'Run', 'Terminal', 'Help']
const mode = window.mode
function closed() {
  window.closedAt ??= performance.now()
}

function Radix() {
  return <Menu.Root defaultOpen modal={false}>
    <Menu.Trigger style={{ position: 'fixed', left: 51, top: 26, height: 20 }}>Menu</Menu.Trigger>
    <Menu.Content align="start" avoidCollisions={false}>
      <Menu.Sub onOpenChange={open => { if (!open) closed() }}>
        <Menu.SubTrigger className="row" id="file">File</Menu.SubTrigger>
        <Menu.SubContent id="child" sideOffset={4} alignOffset={-4} avoidCollisions={false}>
          <Menu.Item>Open</Menu.Item>
        </Menu.SubContent>
      </Menu.Sub>
      {rows.map(name => <Menu.Item key={name} className="row">{name}</Menu.Item>)}
    </Menu.Content>
  </Menu.Root>
}

function Floating() {
  const [open, setOpen] = useState(false)
  const { refs, context } = useFloating({
    open, placement: 'right-start',
    onOpenChange(value) {
      if (!value) closed()
      setOpen(value)
    },
  })
  const hover = useHover(context, { handleClose: safePolygon({ requireIntent: mode === 'floating' }) })
  const { getReferenceProps, getFloatingProps } = useInteractions([hover])
  return <>
    <div className="row" id="file" ref={refs.setReference} {...getReferenceProps()}>File</div>
    {rows.map(name => <div key={name} className="row">{name}</div>)}
    {open && <div id="child" className="placed" ref={refs.setFloating} {...getFloatingProps()}>Open</div>}
  </>
}

function Timed() {
  const [open, setOpen] = useState(false)
  const origin = React.useRef(null)
  let trip, timer
  const clear = () => {
    clearTimeout(timer)
    trip?.clear()
  }
  const cancel = () => {
    clear()
    trip?.cancel()
  }
  const close = () => {
    closed()
    setOpen(false)
  }
  const enter = () => {
    if (trip) trip.schedule(close)
    else timer = setTimeout(close, Number(mode))
  }
  return <div onPointerMove={e => trip?.move(e.clientX, e.clientY)}>
    <div id="file" className="row" onPointerEnter={() => { cancel(); setOpen(true) }}
      onPointerMove={e => { origin.current = { x: e.clientX, y: e.clientY, t: performance.now() } }}
      onPointerLeave={() => {
        if (mode === 'along') trip = createSubmenuTrip(origin.current, panel, 100)
      }}>File</div>
    {rows.map(name => <div key={name} className="row" onPointerEnter={enter} onPointerLeave={clear}>{name}</div>)}
    {open && <div id="child" className="placed" onPointerEnter={cancel}>Open</div>}
  </div>
}

const panel = { left: 285, top: 42, right: 617, bottom: 537 }
const App = mode === 'radix' ? Radix : mode.startsWith('floating') ? Floating : Timed
createRoot(document.getElementById('root')).render(<App />)

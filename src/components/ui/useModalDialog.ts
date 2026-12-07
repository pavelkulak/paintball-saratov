'use client'

import { useEffect, type RefObject } from 'react'

let openDialogs = 0
let bodyOverflow = ''
let rootOverflow = ''
let initialFocus: HTMLElement | null = null

export function useModalDialog(
  dialogRef: RefObject<HTMLDialogElement | null>,
  isOpen: boolean,
) {
  useEffect(() => {
    const dialog = dialogRef.current
    if (!isOpen || !dialog) return

    const previousFocus =
      document.activeElement instanceof HTMLElement
        ? document.activeElement
        : null

    if (!dialog.open) dialog.showModal()

    if (openDialogs === 0) {
      bodyOverflow = document.body.style.overflow
      rootOverflow = document.documentElement.style.overflow
      initialFocus = previousFocus
      document.body.style.overflow = 'hidden'
      document.documentElement.style.overflow = 'hidden'
    }
    openDialogs += 1

    return () => {
      if (dialog.open) dialog.close()
      openDialogs -= 1

      let returnFocus = previousFocus
      if (openDialogs === 0) {
        document.body.style.overflow = bodyOverflow
        document.documentElement.style.overflow = rootOverflow
        returnFocus = initialFocus
        initialFocus = null
      }
      if (returnFocus?.isConnected) returnFocus.focus({ preventScroll: true })
    }
  }, [dialogRef, isOpen])
}

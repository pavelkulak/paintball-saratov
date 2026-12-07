'use client'

import { useId, useRef } from 'react'
import { createPortal } from 'react-dom'

import { CloseIcon } from '@/components/icons/CloseIcon'
import { useModalDialog } from '@/components/ui/useModalDialog'
import type { Review } from '@/lib/bitrix/home-schema'

import { formatReviewDate } from './review.utils'
import { ReviewAvatar } from './ReviewAvatar'
import { ReviewRating } from './ReviewRating'

export function ReviewDetailsModal({
  review,
  onClose,
}: {
  review: Review
  onClose: () => void
}) {
  const titleId = useId()
  const dialogRef = useRef<HTMLDialogElement>(null)
  const canUseDom = typeof document !== 'undefined'
  const formattedDate = formatReviewDate(review.publishedAt)

  useModalDialog(dialogRef, true)

  if (!canUseDom) {
    return null
  }

  return createPortal(
    <dialog
      ref={dialogRef}
      aria-labelledby={titleId}
      className="fixed inset-0 m-0 h-full max-h-none w-full max-w-none cursor-pointer overflow-hidden overscroll-contain border-0 bg-transparent p-4 [&::backdrop]:bg-black/65 [&[open]]:flex [&[open]]:items-center [&[open]]:justify-center"
      onCancel={(event) => {
        event.preventDefault()
        event.stopPropagation()
        onClose()
      }}
      onClose={(event) => {
        if (event.target !== event.currentTarget) return
        event.stopPropagation()
        if (!event.currentTarget.open) onClose()
      }}
      onClick={(event) => {
        if (event.target === event.currentTarget) onClose()
      }}
    >
      <div className="bg-surface text-ink relative flex max-h-[calc(100dvh_-_32px)] w-full max-w-[560px] cursor-default flex-col rounded-[24px] p-5 md:p-6">
        <div className="flex shrink-0 items-start justify-between gap-4">
          <div className="flex min-w-0 items-center gap-3">
            <ReviewAvatar
              name={review.name}
              avatarUrl={review.avatarUrl}
              sizes="64px"
              className="size-16 text-base"
            />

            <div className="min-w-0">
              <h2
                id={titleId}
                className="truncate text-xl leading-none font-semibold"
              >
                {review.name}
              </h2>
              <div className="mt-2 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs leading-none">
                <ReviewRating rating={review.rating} />
                <time className="text-muted" dateTime={review.publishedAt}>
                  {formattedDate}
                </time>
              </div>
            </div>
          </div>

          <button
            type="button"
            aria-label="Закрыть отзыв"
            onClick={onClose}
            className="text-ink/60 hover:text-ink focus-visible:ring-primary shrink-0 cursor-pointer rounded-full p-1 transition-colors focus-visible:ring-2 focus-visible:outline-none"
          >
            <CloseIcon aria-hidden="true" className="size-6" />
          </button>
        </div>

        <div className="mt-5 max-h-[min(65svh,520px)] min-h-0 overflow-y-auto overscroll-contain pr-2">
          <p className="text-base leading-[1.35] [overflow-wrap:anywhere] break-words">
            «{review.text}»
          </p>
        </div>
      </div>
    </dialog>,
    document.body,
  )
}

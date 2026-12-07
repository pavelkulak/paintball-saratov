'use client'

import clsx from 'clsx'
import Image from 'next/image'
import { useState } from 'react'

import { Button } from '@/components/ui/Button'

import { ScenarioModal } from './ScenarioModal'
import type { ScenarioCardData } from './scenarios.types'
import styles from './scenario-card.module.css'

type ScenarioCardProps = {
  scenario: ScenarioCardData
  variant?: 'mobile' | 'desktop'
}

export function ScenarioCard({
  scenario,
  variant = 'mobile',
}: ScenarioCardProps) {
  const isDesktop = variant === 'desktop'
  const [modalOpen, setModalOpen] = useState(false)

  return (
    <>
      <article
        className={clsx(
          'flex min-h-0 w-full flex-col self-stretch overflow-hidden rounded-[24px] bg-white',
          isDesktop && styles.desktop,
        )}
      >
        <div
          className={clsx(
            styles.image,
            isDesktop
              ? 'relative m-3 aspect-[365/200] shrink-0 overflow-hidden rounded-[12px]'
              : 'relative m-1 aspect-[320/152] shrink-0 overflow-hidden rounded-[20px]',
          )}
        >
          <Image
            src={scenario.image}
            alt={scenario.title}
            fill
            sizes="(min-width: 1280px) 380px, 328px"
            className="object-cover"
          />
        </div>
        <div
          className={clsx(
            'text-ink flex min-h-0 flex-auto flex-col',
            styles.content,
            isDesktop ? 'px-6 pt-2 pb-4' : 'px-4 pt-5 pb-4',
          )}
        >
          <h3
            className={`leading-[1.2] font-semibold ${isDesktop ? 'text-2xl' : 'text-xl'}`}
          >
            {scenario.title}
          </h3>
          <dl className={clsx('mt-5 mb-6 flex flex-col gap-4', styles.fields)}>
            {scenario.fields.map((field) => (
              <div
                className={clsx('flex flex-col gap-1.5', styles.field)}
                key={field.label}
              >
                <dt className="text-muted text-sm leading-[1.2]">
                  {field.label}
                </dt>
                <dd
                  className={`leading-[1.3] ${isDesktop ? 'text-base' : 'text-sm'}`}
                >
                  {field.value}
                </dd>
              </div>
            ))}
          </dl>
          <Button
            type="button"
            variant="primary"
            aria-haspopup="dialog"
            aria-expanded={modalOpen}
            onClick={() => setModalOpen(true)}
            className="mt-auto min-h-[50px] w-full max-w-none shrink-0 rounded-[20px] px-5 py-3 text-base leading-[1.2] font-bold"
          >
            Смотреть сценарии
          </Button>
        </div>
      </article>
      {modalOpen && (
        <ScenarioModal
          scenario={scenario}
          onClose={() => setModalOpen(false)}
        />
      )}
    </>
  )
}

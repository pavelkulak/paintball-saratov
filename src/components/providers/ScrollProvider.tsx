'use client'

import { usePathname, useRouter } from 'next/navigation'
import type Lenis from 'lenis'
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from 'react'

import { normalizePathname, type AudienceId } from '@/lib/audience'
import { prepareAudienceArtwork } from '@/lib/audience-artwork'
import {
  SMOOTH_SCROLL_QUERY,
  captureScrollScene,
  captureScrollSection,
  getRestoredSectionScroll,
  loadScrollTrigger,
  nextFrame,
  refreshScrollTriggers,
  restoreScrollScene,
  scrollScenesAreReady,
  waitForCondition,
  type ScrollScenePosition,
  type ScrollSectionPosition,
} from '@/lib/scroll-scenes'

const SCENE_READY_TIMEOUT = 3500
const NAVIGATION_TIMEOUT = 12000
const REVEAL_DURATION = 540

type ScrollProviderProps = {
  outsideContent?: ReactNode
  children: ReactNode
}

type ScrollTarget = number | HTMLElement

type AudienceNavigation = {
  href: string
  audience: AudienceId
  timeout: number
  scene: ScrollScenePosition | null
  section: ScrollSectionPosition | null
  previousAudience: AudienceId
  startedAt: number
  revealing: boolean
}

const AudienceNavigationContext = createContext<{
  pendingHref: string | null
  artworkAudience: AudienceId | null
  navigate: (href: string, audience: AudienceId) => void
} | null>(null)

export function useAudienceNavigation() {
  return useContext(AudienceNavigationContext)
}

function getAnchorOffset(target: HTMLElement) {
  return Number.parseFloat(getComputedStyle(target).scrollMarginBlockStart) || 0
}

const SmoothScrollContext = createContext<
  (target: ScrollTarget, smooth?: boolean) => void
>((target, smooth = true) => {
  if (typeof target === 'number') {
    window.scrollTo({ top: target, behavior: smooth ? 'smooth' : 'auto' })
    return
  }

  target.scrollIntoView({
    behavior: smooth ? 'smooth' : 'auto',
    block: 'start',
  })
})

export function useSmoothScroll() {
  return useContext(SmoothScrollContext)
}

export function ScrollProvider({
  children,
  outsideContent,
}: ScrollProviderProps) {
  const pathname = usePathname()
  const router = useRouter()
  const previousPathnameRef = useRef(pathname)
  const lenisRef = useRef<Lenis | null>(null)
  const contentRef = useRef<HTMLDivElement>(null)
  const navigationRef = useRef<AudienceNavigation | null>(null)
  const [pendingHref, setPendingHref] = useState<string | null>(null)
  const [artworkAudience, setArtworkAudience] = useState<AudienceId | null>(
    null,
  )
  const [isRevealing, setIsRevealing] = useState(false)
  const scrollTo = useCallback((target: ScrollTarget, smooth = true) => {
    const lenis = lenisRef.current

    if (lenis) {
      lenis.resize()
      lenis.scrollTo(target, {
        offset: typeof target === 'number' ? 0 : -getAnchorOffset(target),
        immediate: !smooth,
        force: !smooth,
      })
      return
    }

    if (typeof target === 'number') {
      window.scrollTo({ top: target, behavior: smooth ? 'smooth' : 'auto' })
      return
    }

    target.scrollIntoView({
      behavior: smooth ? 'smooth' : 'auto',
      block: 'start',
    })
  }, [])

  const syncScrollLock = useCallback(() => {
    const lenis = lenisRef.current
    if (!lenis) return

    // The loader and modal dialogs already own the page overflow lock.
    const locked =
      Boolean(navigationRef.current) ||
      [document.documentElement, document.body].some((element) =>
        ['hidden', 'clip'].includes(element.style.overflow),
      )
    if (locked) lenis.stop()
    else lenis.start()
  }, [])

  const finishNavigation = useCallback((navigation: AudienceNavigation) => {
    if (navigationRef.current !== navigation || navigation.revealing) return
    navigation.revealing = true
    window.clearTimeout(navigation.timeout)
    const page = document.querySelector<HTMLElement>('[data-audience-page]')
    setArtworkAudience(
      (page?.dataset.audiencePage as AudienceId) ?? navigation.previousAudience,
    )
    setIsRevealing(true)
    navigation.timeout = window.setTimeout(
      () => {
        if (navigationRef.current !== navigation) return
        navigationRef.current = null
        setPendingHref(null)
        setArtworkAudience(null)
        setIsRevealing(false)
      },
      window.matchMedia('(prefers-reduced-motion: reduce)').matches
        ? 0
        : REVEAL_DURATION,
    )
  }, [])

  const navigateToAudience = useCallback(
    (href: string, audience: AudienceId) => {
      if (navigationRef.current) return

      const content = contentRef.current
      const source = document.querySelector<HTMLElement>('[data-audience-page]')
      const previousAudience =
        (source?.dataset.audiencePage as AudienceId) ?? audience
      const navigation: AudienceNavigation = {
        href,
        audience,
        timeout: 0,
        scene: null,
        section: content && captureScrollSection(content),
        previousAudience,
        startedAt: performance.now(),
        revealing: false,
      }
      navigationRef.current = navigation
      lenisRef.current?.stop()
      navigation.timeout = window.setTimeout(
        () => finishNavigation(navigation),
        NAVIGATION_TIMEOUT,
      )
      setPendingHref(href)
      setArtworkAudience(previousAudience)
      setIsRevealing(false)

      void (async () => {
        if (source) {
          try {
            const ScrollTrigger = await loadScrollTrigger()
            navigation.scene = captureScrollScene(ScrollTrigger, source)
          } catch {
            // Navigation can still proceed if the optional animation module fails.
          }
        }

        if (navigationRef.current === navigation) {
          router.push(href, { scroll: false })
        }
      })()
    },
    [finishNavigation, router],
  )

  useEffect(() => {
    return () => {
      const navigation = navigationRef.current
      if (navigation) window.clearTimeout(navigation.timeout)
      navigationRef.current = null
    }
  }, [])

  useEffect(() => {
    syncScrollLock()
    if (!pendingHref) return
    const preventScroll = (event: Event) => event.preventDefault()
    window.addEventListener('wheel', preventScroll, { passive: false })
    window.addEventListener('touchmove', preventScroll, { passive: false })
    return () => {
      window.removeEventListener('wheel', preventScroll)
      window.removeEventListener('touchmove', preventScroll)
    }
  }, [pendingHref, syncScrollLock])

  useEffect(() => {
    if (previousPathnameRef.current === pathname) {
      return
    }

    previousPathnameRef.current = pathname

    let disposed = false
    const navigation = navigationRef.current
    if (
      navigation &&
      normalizePathname(pathname) === normalizePathname(navigation.href)
    ) {
      const shouldStop = () => disposed || navigationRef.current !== navigation
      const findPage = () =>
        document.querySelector<HTMLElement>(
          `[data-audience-page="${navigation.audience}"]`,
        )

      void (async () => {
        try {
          const ScrollTrigger = await loadScrollTrigger()
          await waitForCondition(
            () => {
              const page = findPage()
              return Boolean(page && scrollScenesAreReady(ScrollTrigger, page))
            },
            SCENE_READY_TIMEOUT,
            shouldStop,
          )

          await nextFrame()
          if (shouldStop()) return

          await refreshScrollTriggers(ScrollTrigger, false)
          if (shouldStop()) return

          const page = findPage()
          const restoredScene =
            page &&
            navigation.scene &&
            restoreScrollScene(ScrollTrigger, page, navigation.scene, (top) =>
              scrollTo(top, false),
            )

          const content = contentRef.current
          if (page && !restoredScene && content && navigation.section) {
            const top = getRestoredSectionScroll(
              content,
              navigation.section,
              window.scrollY,
            )
            if (top !== null) {
              scrollTo(top, false)
              ScrollTrigger.update()
            }
          }

          await nextFrame()
          if (page) {
            await prepareAudienceArtwork(
              page,
              navigation.audience,
              navigation.previousAudience,
            )
          }
          // Let the dimmer enter even when a cached route resolves immediately.
          await waitForCondition(
            () => performance.now() - navigation.startedAt >= 220,
            220,
            shouldStop,
          )
        } catch {
          // Release the interface even when an animation cannot initialize.
        } finally {
          if (!disposed) finishNavigation(navigation)
        }
      })()

      return () => {
        disposed = true
      }
    }

    if (navigation) queueMicrotask(() => finishNavigation(navigation))

    let firstFrame = 0
    let secondFrame = 0

    void import('gsap/ScrollTrigger').then(({ ScrollTrigger }) => {
      if (disposed) {
        return
      }

      firstFrame = window.requestAnimationFrame(() => {
        secondFrame = window.requestAnimationFrame(() => {
          if (!disposed) {
            ScrollTrigger.refresh(true)
          }
        })
      })
    })

    return () => {
      disposed = true
      window.cancelAnimationFrame(firstFrame)
      window.cancelAnimationFrame(secondFrame)
    }
  }, [finishNavigation, pathname, scrollTo])

  useEffect(() => {
    const media = window.matchMedia(SMOOTH_SCROLL_QUERY)
    let disposed = false
    let activationId = 0
    let refreshFrame = 0
    let destroyLenis: (() => void) | undefined
    let scheduleRefresh: (() => void) | undefined

    const deactivate = (refresh = true) => {
      destroyLenis?.()
      destroyLenis = undefined
      lenisRef.current = null

      if (refresh) {
        scheduleRefresh?.()
      }
    }

    const syncLenis = () => {
      const currentActivationId = ++activationId

      if (!media.matches) {
        deactivate()
        return
      }

      void Promise.all([
        import('gsap'),
        import('gsap/ScrollTrigger'),
        import('lenis'),
      ]).then(([{ default: gsap }, { ScrollTrigger }, { default: Lenis }]) => {
        if (
          disposed ||
          currentActivationId !== activationId ||
          !media.matches
        ) {
          return
        }

        scheduleRefresh = () => {
          if (disposed) {
            return
          }

          window.cancelAnimationFrame(refreshFrame)
          refreshFrame = window.requestAnimationFrame(() => {
            if (!disposed) {
              ScrollTrigger.refresh(true)
            }
          })
        }

        deactivate(false)
        gsap.registerPlugin(ScrollTrigger)

        const lenis = new Lenis({
          autoRaf: false,
          smoothWheel: true,
          syncTouch: false,
          lerp: 0.1,
          prevent: (node) => node.tagName === 'DIALOG',
        })
        lenisRef.current = lenis
        syncScrollLock()

        const updateScrollTrigger = () => ScrollTrigger.update()
        const tick = (time: number) => lenis.raf(time * 1000)
        lenis.on('scroll', updateScrollTrigger)
        gsap.ticker.add(tick)
        gsap.ticker.lagSmoothing(0)

        const lockObserver = new MutationObserver(syncScrollLock)
        for (const element of [document.documentElement, document.body]) {
          lockObserver.observe(element, {
            attributes: true,
            attributeFilter: ['style'],
          })
        }

        ScrollTrigger.refresh(true)

        destroyLenis = () => {
          lockObserver.disconnect()
          gsap.ticker.remove(tick)
          lenis.off('scroll', updateScrollTrigger)
          if (lenisRef.current === lenis) {
            lenisRef.current = null
          }
          lenis.destroy()
        }
      })
    }

    syncLenis()
    media.addEventListener('change', syncLenis)

    return () => {
      disposed = true
      activationId += 1
      media.removeEventListener('change', syncLenis)
      scheduleRefresh = undefined
      deactivate(false)
      window.cancelAnimationFrame(refreshFrame)
    }
  }, [syncScrollLock])

  return (
    <SmoothScrollContext.Provider value={scrollTo}>
      <AudienceNavigationContext.Provider
        value={{ pendingHref, artworkAudience, navigate: navigateToAudience }}
      >
        <div className="contents" inert={Boolean(pendingHref)}>
          {outsideContent}
        </div>
        <div
          ref={contentRef}
          inert={Boolean(pendingHref)}
          className="min-h-screen overflow-visible"
        >
          {children}
        </div>
        <div
          aria-hidden={!pendingHref}
          role="status"
          data-audience-dimmer
          style={{
            opacity: pendingHref && !isRevealing ? 1 : 0,
            transitionDuration: isRevealing ? '420ms' : '220ms',
            pointerEvents: pendingHref ? 'auto' : 'none',
          }}
          className="fixed inset-0 z-[90] touch-none bg-black/45 transition-opacity ease-in-out motion-reduce:transition-none"
        >
          {pendingHref && (
            <span className="sr-only">Загружаем выбранную вкладку</span>
          )}
        </div>
      </AudienceNavigationContext.Provider>
    </SmoothScrollContext.Provider>
  )
}

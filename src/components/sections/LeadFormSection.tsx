import { LeadForm } from '@/components/booking/LeadForm'
import { SectionSplatters } from '@/components/sections/SectionSplatters'

export function LeadFormSection() {
  return (
    <div className="page-section-gap relative">
      <SectionSplatters section="lead" />
      <section
        id="lead-form"
        aria-labelledby="lead-form-title"
        className="section-anchor page-container bg-primary text-primary-foreground rounded-[50px] px-4 py-[60px] md:p-12 xl:grid xl:grid-cols-[minmax(0,1fr)_540px] xl:gap-[52px] xl:px-[52px] xl:py-[25px]"
      >
        <header className="mx-auto flex max-w-[451px] flex-col items-center gap-4 text-center xl:mx-0 xl:items-start xl:pt-[27px] xl:text-left">
          <h2
            id="lead-form-title"
            className="font-display max-w-[389px] text-[40px] leading-[0.98] font-bold tracking-[0.03em] uppercase"
          >
            Активный праздник, который запомнится
          </h2>
          <p className="text-background/60 text-base leading-[1.2]">
            Оставьте заявку — поможем подобрать формат, обсудим детали и соберём
            праздник без стресса
          </p>
        </header>

        <LeadForm className="mx-auto mt-[52px] max-w-[540px] xl:mx-0 xl:mt-0" />
      </section>
    </div>
  )
}

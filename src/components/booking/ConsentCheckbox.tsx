export function ConsentCheckbox({ className = '' }: { className?: string }) {
  return (
    <label
      className={`text-background/60 mt-5 flex items-start gap-2 text-sm leading-[17px] ${className}`}
    >
      <span className="relative mt-0.5 inline-flex size-6 shrink-0">
        <input
          required
          className="peer focus-visible:outline-background block size-full appearance-none rounded-[4px] border border-[#334a38] bg-white focus-visible:outline-2 focus-visible:-outline-offset-2"
          name="consent"
          type="checkbox"
        />
        <svg
          aria-hidden="true"
          viewBox="0 0 24 24"
          fill="none"
          className="pointer-events-none absolute inset-0 hidden size-full text-[#334a38] peer-checked:block"
        >
          <path
            d="m3 12 5 5L21 6"
            stroke="currentColor"
            strokeWidth="2.5"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      </span>
      <span className="min-w-0">
        Нажимая на кнопку «Оставить заявку», вы подтверждаете, что ознакомлены с
        политикой конфиденциальности и согласны с обработкой персональных данных
      </span>
    </label>
  )
}

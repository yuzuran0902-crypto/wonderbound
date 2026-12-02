import type { ReactNode } from 'react'

type PanelProps = {
  children: ReactNode
  className?: string
  title?: string
}

export function Panel({ children, className = '', title }: PanelProps) {
  return (
    <section className={`panel ${className}`.trim()}>
      {title ? <h2 className="panel__title">{title}</h2> : null}
      {children}
    </section>
  )
}

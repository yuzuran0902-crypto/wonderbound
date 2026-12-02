type ScreenHeaderProps = {
  eyebrow: string
  title: string
  description: string
}

export function ScreenHeader({ eyebrow, title, description }: ScreenHeaderProps) {
  return (
    <header className="screen-header">
      <p className="screen-header__eyebrow">{eyebrow}</p>
      <h1>{title}</h1>
      <p className="screen-header__description">{description}</p>
    </header>
  )
}

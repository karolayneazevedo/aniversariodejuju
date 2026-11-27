import { Link } from 'react-router-dom'

export default function NotFoundPage() {
  return (
    <section className="screen center-screen">
      <div className="panel intro">
        <div className="intro__icon">🌀</div>
        <h1 className="intro__title">Portal perdido!</h1>
        <p className="muted">Esta página não existe no K-POP UNIVERSE.</p>
        <Link className="btn btn--play" to="/">Voltar ao início</Link>
      </div>
    </section>
  )
}

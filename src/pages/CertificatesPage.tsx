import TopBar from '../components/TopBar'

const CERTIFICATES = [
  { id: 'estrela-ascensao', name: 'Estrela em Ascensão', icon: '🌟', how: 'Complete sua primeira missão.' },
  { id: 'superstar', name: 'Superstar K-pop', icon: '🎤', how: 'Ganhe 3 estrelas no Dance Challenge.' },
  { id: 'mestre-universo', name: 'Mestre do Universo', icon: '🌌', how: 'Recupere as sete notas.' },
  { id: 'amigo-festa', name: 'Amigo da Festa', icon: '💌', how: 'Deixe um recado no Mural da Festa.' },
  { id: 'grande-explorador', name: 'Grande Explorador', icon: '🧭', how: 'Jogue os sete jogos.' },
]

export default function CertificatesPage() {
  return (
    <section className="screen hall">
      <TopBar back="/" backLabel="Início" />
      <h1 className="map__title">Certificados</h1>
      <p className="center"><span className="badge badge--soon">Em breve</span></p>
      <p className="muted center">Os certificados para baixar estão sendo preparados. Veja como ganhar cada um:</p>
      <div className="hall__grid">
        {CERTIFICATES.map((c) => (
          <div key={c.id} className="trophy" style={{ ['--c' as string]: '#FFD66B' }}>
            <span className="trophy__icon">{c.icon}</span>
            <span className="trophy__name">{c.name}</span>
            <small>{c.how}</small>
          </div>
        ))}
      </div>
    </section>
  )
}

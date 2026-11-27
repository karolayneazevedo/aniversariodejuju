import { forwardRef } from 'react'
import IdolStage from './IdolStage'
import { GROUPS, GROUP_CARD_NAME, POWERS, displayName, optionById, type FrameId, type IdolChoices } from './engine'

interface Props {
  choices: IdolChoices
  frame: FrameId
  date?: string
  mini?: boolean
}

const fmtDate = (iso?: string) => {
  const d = iso ? new Date(iso) : new Date()
  return Number.isNaN(d.getTime()) ? '' : d.toLocaleDateString('pt-BR')
}

/** Card colecionável. Tudo em CSS/SVG inline para exportar bem em PNG. */
const IdolCard = forwardRef<HTMLDivElement, Props>(function IdolCard({ choices, frame, date, mini = false }, ref) {
  const group = optionById(GROUPS, choices.group)
  const power = optionById(POWERS, choices.power)
  const name = displayName(choices)
  return (
    <div ref={ref} className={`idol-card idol-frame--${frame} ${mini ? 'idol-card--mini' : ''}`}>
      <div className="idol-card__inner">
        <div className="idol-card__top">
          <span className="idol-card__group" style={{ background: group.color }}>{group.icon} {GROUP_CARD_NAME[choices.group]}</span>
          <span className="idol-card__brand">K-POP UNIVERSE</span>
        </div>
        <div className="idol-card__art">
          <IdolStage choices={choices} title={`Ilustração de ${name}`} />
        </div>
        <div className={`idol-card__name ${Array.from(name).length > 11 ? 'idol-card__name--long' : ''}`}>{name}</div>
        <div className="idol-card__power" style={{ color: power.color }}>
          {power.icon} <span>{power.label}</span>
        </div>
        <div className="idol-card__date">Criado no Camarim Idol · {fmtDate(date)}</div>
      </div>
    </div>
  )
})

export default IdolCard

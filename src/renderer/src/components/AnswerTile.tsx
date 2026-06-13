import type { JSX } from 'react'

type Tone = 'idle' | 'correct' | 'wrong'

interface Props {
  label: string
  text: string
  tone?: Tone
  selected?: boolean
  disabled?: boolean
  onClick?: () => void
}

export function AnswerTile({
  label,
  text,
  tone = 'idle',
  selected,
  disabled,
  onClick
}: Props): JSX.Element {
  const classes = ['tile']
  if (tone !== 'idle') classes.push(tone)
  if (selected && tone === 'idle') classes.push('selected')
  return (
    <button className={classes.join(' ')} disabled={disabled} onClick={onClick} type="button">
      <span className="letter">{label}</span>
      <span>{text}</span>
    </button>
  )
}

import type { Ref } from 'react'
import { format, parseISO } from 'date-fns'
import { ru } from 'date-fns/locale'
import { ChevronLeft, ChevronRight } from 'lucide-react'
import { motion, useReducedMotion } from 'motion/react'
import { Button } from '@/shared/components/ui/button'
import { easeOut } from '@/shared/lib/motion'
import { MobileDateSheet } from './MobileDateSheet'

export type Mode = 'day' | 'week'

function displayDate(date: string, pattern: string) {
  return format(parseISO(date), pattern, { locale: ru })
}

function rangeLabel(dates: string[]) {
  const first = dates[0]
  const last = dates[dates.length - 1]
  if (first === last) return displayDate(first, 'd MMMM yyyy')
  const startPattern = first.slice(0, 7) === last.slice(0, 7) ? 'd'
    : first.slice(0, 4) === last.slice(0, 4) ? 'd MMMM' : 'd MMMM yyyy'
  return `${displayDate(first, startPattern)} - ${displayDate(last, 'd MMMM yyyy')}`
}

interface Props {
  date: string
  dates: string[]
  today: string
  todayButton: Ref<HTMLButtonElement>
  mode: Mode
  onSelect: (date: string) => void
  onStep: (direction: number) => void
  onToday: () => void
  onMode: (mode: Mode) => void
}

export function CalendarToolbar({ date, dates, today, todayButton, mode, onSelect, onStep, onToday, onMode }: Props) {
  const reduced = useReducedMotion()
  const label = rangeLabel(dates)

  return (
    <nav className="schedule-toolbar" aria-label="Управление расписанием">
      <div className="toolbar-dates">
        <span className="date-range" aria-live="polite">{label}</span>
        <MobileDateSheet date={date} today={today} label={label} onSelect={onSelect} />
        <div className="toolbar-controls">
          <Button variant="outline" size="icon" aria-label={mode === 'week' ? 'Предыдущая неделя' : 'Предыдущий день'}
            onClick={() => onStep(-1)}><ChevronLeft /></Button>
          <Button variant="outline" size="icon" aria-label={mode === 'week' ? 'Следующая неделя' : 'Следующий день'}
            onClick={() => onStep(1)}><ChevronRight /></Button>
          <Button variant="outline" ref={todayButton} onClick={onToday}>Сегодня</Button>
        </div>
      </div>
      <div className="mode-switch" role="group" aria-label="Вид календаря">
        {(['day', 'week'] as const).map((option) => (
          <button type="button" key={option} aria-pressed={mode === option} onClick={() => onMode(option)}>
            {mode === option && <motion.span className="mode-indicator" layoutId={reduced ? undefined : 'calendar-mode'}
              transition={{ duration: .2, ease: easeOut }} />}
            <span>{option === 'day' ? 'День' : 'Неделя'}</span>
          </button>
        ))}
      </div>
    </nav>
  )
}

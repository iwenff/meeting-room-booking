import { useState } from 'react'
import { CalendarDays, X } from 'lucide-react'
import { Dialog } from 'radix-ui'
import { Button } from '@/shared/components/ui/button'
import { SheetHandle } from '@/shared/components/ui/sheet-handle'
import { MiniCalendar } from './MiniCalendar'

export function MobileDateSheet({ date, today, label, onSelect }: {
  date: string; today: string; label: string; onSelect: (date: string) => void
}) {
  const [open, setOpen] = useState(false)
  const [next, setNext] = useState<string>()
  const close = () => setOpen(false)
  return (
    <Dialog.Root open={open} onOpenChange={setOpen}>
      <Dialog.Trigger asChild><Button variant="outline" className="mobile-range" aria-label="Выбрать дату">
        <CalendarDays /> {label}
      </Button></Dialog.Trigger>
      <Dialog.Portal>
        <Dialog.Overlay className="dialog-overlay" />
        <Dialog.Content className="booking-dialog date-sheet" data-sheet="true"
          onCloseAutoFocus={() => { if (next) { onSelect(next); setNext(undefined) } }}>
          <SheetHandle onDismiss={close} />
          <div className="dialog-heading">
            <Dialog.Title>Выберите дату</Dialog.Title>
            <Dialog.Close asChild><Button variant="ghost" size="icon" aria-label="Закрыть календарь"><X /></Button></Dialog.Close>
          </div>
          <Dialog.Description className="sr-only">Календарь выбора даты встречи</Dialog.Description>
          <MiniCalendar date={next ?? date} today={today} onSelect={(day) => { setNext(day); close() }} />
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  )
}

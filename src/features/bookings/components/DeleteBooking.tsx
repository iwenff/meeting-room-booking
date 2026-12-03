import { useState } from 'react'
import { AlertDialog } from 'radix-ui'
import { Trash2 } from 'lucide-react'
import { Button } from '@/shared/components/ui/button'
import { ApiError } from '@/shared/api/request'
import { useBookingChange } from '../hooks/use-bookings'
import type { Booking } from '../model/booking'

export function DeleteBooking({ booking, onDeleted, disabled }: { booking: Booking; onDeleted: () => void; disabled?: boolean }) {
  const [open, setOpen] = useState(false)
  const [message, setMessage] = useState('')
  const mutation = useBookingChange()

  async function remove() {
    setMessage('')
    try {
      await mutation.mutateAsync({ type: 'delete', id: booking.id, date: booking.date })
      setOpen(false)
      onDeleted()
    } catch (error) {
      setMessage(error instanceof ApiError ? error.message : 'Не удалось удалить бронирование. Попробуйте ещё раз.')
    }
  }

  return (
    <AlertDialog.Root open={open} onOpenChange={(next) => {
      if (!mutation.isPending) {
        setMessage('')
        setOpen(next)
      }
    }}>
      <AlertDialog.Trigger asChild>
        <Button className="delete-trigger" variant="ghost" disabled={disabled}><Trash2 /> Удалить</Button>
      </AlertDialog.Trigger>
      <AlertDialog.Portal>
        <AlertDialog.Overlay className="dialog-overlay delete-overlay" />
        <AlertDialog.Content className="confirm-dialog">
          <AlertDialog.Title className="text-xl font-semibold">Удалить бронирование?</AlertDialog.Title>
          <AlertDialog.Description className="mt-2 break-words text-muted-foreground">
            «{booking.title}» будет удалено из расписания.
          </AlertDialog.Description>
          {message && <p className="field-error mt-4" role="alert">{message}</p>}
          <div className="mt-6 flex justify-end gap-2">
            <AlertDialog.Cancel asChild><Button variant="outline" disabled={mutation.isPending}>Отмена</Button></AlertDialog.Cancel>
            <Button variant="destructive" onClick={remove} disabled={mutation.isPending}>
              {mutation.isPending ? 'Удаляем…' : 'Удалить'}
            </Button>
          </div>
        </AlertDialog.Content>
      </AlertDialog.Portal>
    </AlertDialog.Root>
  )
}

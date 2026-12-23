import { MessageCircle } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { formatFecha } from '@/lib/format'
import { linkWhatsapp } from '@/lib/whatsapp'
import type { Cliente, EstadoCuota } from '@/types'

export function mensajeRecordatorio(c: Cliente, estado: EstadoCuota, gimnasio: string) {
  const venc = formatFecha(c.fechaVencimiento)
  if (estado === 'vencida') {
    return `Hola ${c.nombre}! Te escribimos de ${gimnasio}. Tu cuota venció el ${venc}. Cuando puedas, acercate a recepción para renovarla así seguís entrenando. ¡Gracias!`
  }
  return `Hola ${c.nombre}! Te escribimos de ${gimnasio}. Te recordamos que tu cuota vence el ${venc}. ¡Te esperamos!`
}

export function BotonWhatsapp({ cliente, estado, gimnasio }: { cliente: Cliente; estado: EstadoCuota; gimnasio: string }) {
  const href = linkWhatsapp(cliente.telefono, mensajeRecordatorio(cliente, estado, gimnasio))
  if (!href) return null
  return (
    <Button asChild variant="whatsapp" size="sm" title="Enviar recordatorio por WhatsApp">
      <a href={href} target="_blank" rel="noreferrer">
        <MessageCircle /> WhatsApp
      </a>
    </Button>
  )
}

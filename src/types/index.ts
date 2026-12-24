export type TipoPlan = 'libre' | 'semanal' | 'familiar' | 'convenio'
export type ReglaVencimiento = 'aniversario' | 'mes_calendario'
export type Prorrateo = 'ninguno' | 'mitad' | 'dias'

export interface Plan {
  id: string
  nombre: string
  descripcion: string
  precio: number
  tipo: TipoPlan
  /** Solo para tipo "semanal": cuántos días distintos por semana puede entrar. */
  diasPorSemana?: number
  /** Solo para tipo "familiar": máximo de personas en el grupo (titular incluido). */
  maxIntegrantes?: number
  /** Solo para tipo "convenio". */
  empresa?: string
  reglaVencimiento: ReglaVencimiento
  /** Para "mes_calendario": día del mes siguiente en que vence la cuota (por defecto 10). */
  diaLimitePago: number
  prorrateo: Prorrateo
  activo: boolean
}

export interface Sucursal {
  id: string
  nombre: string
  direccion: string
  /** Link de Google Maps (vacío si no se cargó). */
  mapsUrl: string
  activo: boolean
}

export interface Cliente {
  id: string
  nombre: string
  apellido: string
  dni: string
  telefono: string
  email: string
  /** null solo en clientes cargados antes de que existiera el campo. */
  fechaNacimiento: Date | null
  planId: string
  planNombre: string
  /** Sucursales en las que puede entrar (al menos una). */
  sucursalIds: string[]
  /** Si es integrante de un plan familiar, el id del titular. */
  titularId?: string | null
  fechaAlta: Date
  /** Hasta cuándo puede entrar (inclusive). null = nunca pagó. */
  fechaVencimiento: Date | null
  activo: boolean
  notas: string
}

export type MedioPago = string

export interface Pago {
  id: string
  clienteId: string
  clienteNombre: string
  planId: string
  planNombre: string
  monto: number
  medioPago: MedioPago
  fecha: Date
  periodoDesde: Date
  periodoHasta: Date
  proporcional: boolean
  nota: string
  registradoPor: string
}

export type ResultadoAcceso = 'permitido' | 'denegado'
export type MotivoAcceso =
  | 'ok'
  | 'vencida'
  | 'sin_pago'
  | 'no_existe'
  | 'inactivo'
  | 'limite_semanal'
  | 'otra_sucursal'

export interface Acceso {
  id: string
  sucursalId: string
  sucursalNombre: string
  dni: string
  clienteId: string | null
  clienteNombre: string | null
  fecha: Date
  resultado: ResultadoAcceso
  motivo: MotivoAcceso
}

export interface ConfigGeneral {
  nombreGimnasio: string
  avisoDiasAntes: number
  diasGracia: number
  mediosPago: string[]
}

export const CONFIG_DEFAULT: ConfigGeneral = {
  nombreGimnasio: 'Mi Gimnasio',
  avisoDiasAntes: 5,
  diasGracia: 0,
  mediosPago: ['Efectivo', 'Transferencia', 'Débito', 'Crédito', 'Mercado Pago'],
}

export type EstadoCuota = 'al_dia' | 'por_vencer' | 'vencida' | 'sin_pago'

/** Roles predefinidos (no se pueden borrar). Sus ids son fijos. */
export const ROLES_SISTEMA = ['dueno', 'profe', 'recepcion'] as const

export interface Rol {
  id: string
  nombre: string
  descripcion: string
  /** true para Dueño, Profe y Recepción. */
  sistema: boolean
}

export interface MiembroStaff {
  /** Es el uid de Firebase Auth. */
  id: string
  email: string
  nombre: string
  apellido: string
  fotoUrl: string
  dni: string
  telefono: string
  fechaNacimiento: Date | null
  rolId: string
  activo: boolean
  /** false hasta que completa DNI, teléfono y fecha de nacimiento. */
  perfilCompleto: boolean
  creadoEn: Date | null
}

export type EstadoInvitacion = 'pendiente' | 'aceptada' | 'cancelada'
export type EstadoMail = 'pendiente' | 'enviando' | 'enviado' | 'error'

export interface Invitacion {
  /** Es también el token secreto del link. */
  id: string
  email: string
  rolId: string
  rolNombre: string
  nombreGimnasio: string
  link: string
  estado: EstadoInvitacion
  creadaPor: string
  creadaPorNombre: string
  creadaEn: Date | null
  expiraEn: Date
  aceptadaPor: string | null
  mail: { estado: EstadoMail; error?: string; enviadoEn?: Date | null }
}

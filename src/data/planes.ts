import { addDoc, collection, doc, getDocs, orderBy, query, updateDoc, where, writeBatch, type DocumentData } from 'firebase/firestore'
import { db } from '@/lib/firebase'
import type { Plan } from '@/types'
import { useLiveQuery } from './hooks'

const col = () => collection(db, 'planes')

export const aPlan = (id: string, d: DocumentData): Plan => ({
  id,
  nombre: d.nombre ?? '',
  descripcion: d.descripcion ?? '',
  precio: d.precio ?? 0,
  tipo: d.tipo ?? 'libre',
  diasPorSemana: d.diasPorSemana ?? undefined,
  maxIntegrantes: d.maxIntegrantes ?? undefined,
  empresa: d.empresa ?? undefined,
  reglaVencimiento: d.reglaVencimiento ?? 'aniversario',
  diaLimitePago: d.diaLimitePago ?? 10,
  prorrateo: d.prorrateo ?? 'ninguno',
  activo: d.activo ?? true,
})

export function usePlanes() {
  return useLiveQuery(() => query(col(), orderBy('nombre')), (s) => aPlan(s.id, s.data()), 'planes')
}

export type PlanInput = Omit<Plan, 'id'>

/** Firestore no acepta `undefined`: limpiamos los campos que no aplican al tipo de plan. */
function limpiar(p: PlanInput) {
  return {
    ...p,
    diasPorSemana: p.tipo === 'semanal' ? (p.diasPorSemana ?? 3) : null,
    maxIntegrantes: p.tipo === 'familiar' ? (p.maxIntegrantes ?? 4) : null,
    empresa: p.tipo === 'convenio' ? (p.empresa ?? '') : null,
  }
}

export function crearPlan(p: PlanInput) {
  return addDoc(col(), limpiar(p))
}

export async function actualizarPlan(id: string, p: PlanInput) {
  await updateDoc(doc(db, 'planes', id), limpiar(p))
  // Los clientes guardan una copia del nombre del plan para listarlos sin leer los planes.
  const clientes = await getDocs(query(collection(db, 'clientes'), where('planId', '==', id)))
  const desactualizados = clientes.docs.filter((c) => c.data().planNombre !== p.nombre)
  for (let i = 0; i < desactualizados.length; i += 450) {
    const batch = writeBatch(db)
    for (const c of desactualizados.slice(i, i + 450)) batch.update(c.ref, { planNombre: p.nombre })
    await batch.commit()
  }
}

export function setPlanActivo(id: string, activo: boolean) {
  return updateDoc(doc(db, 'planes', id), { activo })
}

/** Planes de ejemplo para arrancar (se pueden editar o desactivar después). */
export const PLANES_EJEMPLO: PlanInput[] = [
  {
    nombre: 'Pase libre',
    descripcion: 'Todos los días, en cualquier horario.',
    precio: 35000,
    tipo: 'libre',
    reglaVencimiento: 'aniversario',
    diaLimitePago: 10,
    prorrateo: 'ninguno',
    activo: true,
  },
  {
    nombre: '3 veces por semana',
    descripcion: 'Hasta 3 días distintos por semana (lunes a domingo).',
    precio: 28000,
    tipo: 'semanal',
    diasPorSemana: 3,
    reglaVencimiento: 'aniversario',
    diaLimitePago: 10,
    prorrateo: 'ninguno',
    activo: true,
  },
  {
    nombre: 'Familiar',
    descripcion: 'Pase libre para hasta 4 personas. Paga el titular.',
    precio: 90000,
    tipo: 'familiar',
    maxIntegrantes: 4,
    reglaVencimiento: 'mes_calendario',
    diaLimitePago: 10,
    prorrateo: 'mitad',
    activo: true,
  },
  {
    nombre: 'Convenio empresa',
    descripcion: 'Pase libre con precio especial por convenio.',
    precio: 25000,
    tipo: 'convenio',
    empresa: 'Empresa a definir',
    reglaVencimiento: 'mes_calendario',
    diaLimitePago: 10,
    prorrateo: 'mitad',
    activo: true,
  },
]

export async function cargarPlanesEjemplo() {
  for (const p of PLANES_EJEMPLO) await crearPlan(p)
}

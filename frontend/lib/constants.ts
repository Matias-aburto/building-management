// Categorías predefinidas para gastos
export const EXPENSE_CATEGORIES = [
  'Materiales',
  'Mano de obra',
  'Herramientas',
  'Equipamiento',
  'Transporte',
  'Servicios',
  'Permisos y trámites',
  'Seguros',
  'Alquileres',
  'Servicios públicos',
  'Mantenimiento',
  'Otros',
] as const

export type ExpenseCategory = typeof EXPENSE_CATEGORIES[number]


'use client'

import { useState, useEffect } from 'react'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import { Button } from '@/components/ui/button'
import { Edit, Trash2, FileText, Loader2 } from 'lucide-react'
import { getExpenses, deleteExpense, type Expense } from '@/lib/api'
import { useToast } from '@/components/ui/use-toast'
import { format } from 'date-fns'
import { ReceiptsDialog } from './receipts-dialog'

interface ExpensesTableProps {
  onEdit: (expense: Expense) => void
}

export function ExpensesTable({ onEdit }: ExpensesTableProps) {
  const [expenses, setExpenses] = useState<Expense[]>([])
  const [loading, setLoading] = useState(true)
  const [selectedExpense, setSelectedExpense] = useState<Expense | null>(null)
  const [isReceiptsDialogOpen, setIsReceiptsDialogOpen] = useState(false)
  const { toast } = useToast()

  const fetchExpenses = async () => {
    try {
      setLoading(true)
      const data = await getExpenses()
      setExpenses(data)
    } catch (error) {
      toast({
        title: 'Error',
        description: 'No se pudieron cargar los gastos',
        variant: 'destructive',
      })
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchExpenses()
  }, [])

  const handleDelete = async (id: string) => {
    if (!confirm('¿Estás seguro de que quieres eliminar este gasto?')) {
      return
    }

    try {
      await deleteExpense(id)
      toast({
        title: 'Éxito',
        description: 'Gasto eliminado correctamente',
      })
      fetchExpenses()
    } catch (error) {
      toast({
        title: 'Error',
        description: 'No se pudo eliminar el gasto',
        variant: 'destructive',
      })
    }
  }

  const handleViewReceipts = (expense: Expense) => {
    setSelectedExpense(expense)
    setIsReceiptsDialogOpen(true)
  }

  const formatCurrency = (amount: number) => {
    // Formato chileno: punto para miles, sin decimales
    // Ejemplo: $15.000 en lugar de 15000.00
    const formatter = new Intl.NumberFormat('es-CL', {
      style: 'currency',
      currency: 'CLP',
      minimumFractionDigits: 0,
      maximumFractionDigits: 0,
    })
    
    let formatted = formatter.format(amount)
    
    // Asegurar formato chileno: punto para miles
    // Si el navegador no aplica el formato correcto, formatear manualmente
    if (!formatted.includes('.')) {
      // Formatear manualmente con punto para miles
      const parts = amount.toString().split('.')
      const integerPart = parts[0]
      const formattedInteger = integerPart.replace(/\B(?=(\d{3})+(?!\d))/g, '.')
      formatted = `$${formattedInteger}`
    }
    
    return formatted.replace(/\s/g, '')
  }

  if (loading) {
    return (
      <div className="flex justify-center items-center py-10">
        <Loader2 className="h-8 w-8 animate-spin" />
      </div>
    )
  }

  if (expenses.length === 0) {
    return (
      <div className="text-center py-10 text-muted-foreground">
        No hay gastos registrados. Crea tu primer gasto para comenzar.
      </div>
    )
  }

  return (
    <>
      <div className="rounded-md border">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Descripción</TableHead>
              <TableHead>Categoría</TableHead>
              <TableHead>Monto</TableHead>
              <TableHead>Fecha</TableHead>
              <TableHead>Comentarios</TableHead>
              <TableHead>Comprobantes</TableHead>
              <TableHead className="text-right">Acciones</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {expenses.map((expense) => (
              <TableRow key={expense.id}>
                <TableCell className="font-medium">
                  {expense.description}
                </TableCell>
                <TableCell>{expense.category || '-'}</TableCell>
                <TableCell>{formatCurrency(expense.amount)}</TableCell>
                <TableCell>
                  {format(new Date(expense.date), 'dd/MM/yyyy')}
                </TableCell>
                <TableCell>
                  {expense.comments ? (
                    <span className="text-sm text-muted-foreground max-w-xs truncate block" title={expense.comments}>
                      {expense.comments}
                    </span>
                  ) : (
                    <span className="text-sm text-muted-foreground italic">-</span>
                  )}
                </TableCell>
                <TableCell>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => handleViewReceipts(expense)}
                  >
                    <FileText className="h-4 w-4 mr-2" />
                    {expense.receipt_count || 0}
                  </Button>
                </TableCell>
                <TableCell className="text-right">
                  <div className="flex justify-end gap-2">
                    <Button
                      variant="ghost"
                      size="icon"
                      onClick={() => onEdit(expense)}
                    >
                      <Edit className="h-4 w-4" />
                    </Button>
                    <Button
                      variant="ghost"
                      size="icon"
                      onClick={() => handleDelete(expense.id)}
                    >
                      <Trash2 className="h-4 w-4 text-destructive" />
                    </Button>
                  </div>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>

      {selectedExpense && (
        <ReceiptsDialog
          open={isReceiptsDialogOpen}
          onClose={() => {
            setIsReceiptsDialogOpen(false)
            setSelectedExpense(null)
          }}
          expense={selectedExpense}
          onUpdate={fetchExpenses}
        />
      )}
    </>
  )
}


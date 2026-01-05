'use client'

import { ExpensesTable } from '@/components/expenses-table'
import { ExpenseDialog } from '@/components/expense-dialog'
import { Button } from '@/components/ui/button'
import { Plus, Download } from 'lucide-react'
import { useState } from 'react'
import { getExpenses, type Expense } from '@/lib/api'
import * as XLSX from 'xlsx'
import { useToast } from '@/components/ui/use-toast'

export default function ExpensesPage() {
  const [isDialogOpen, setIsDialogOpen] = useState(false)
  const [editingExpense, setEditingExpense] = useState<any>(null)
  const [exporting, setExporting] = useState(false)
  const { toast } = useToast()

  const handleEdit = (expense: any) => {
    setEditingExpense(expense)
    setIsDialogOpen(true)
  }

  const handleClose = () => {
    setIsDialogOpen(false)
    setEditingExpense(null)
  }

  const handleExportToExcel = async () => {
    try {
      setExporting(true)
      const expenses = await getExpenses()

      // Format data for Excel
      const formatCurrency = (amount: number) => {
        return new Intl.NumberFormat('es-CL', {
          style: 'currency',
          currency: 'CLP',
          minimumFractionDigits: 0,
          maximumFractionDigits: 0,
        }).format(amount).replace(/\s/g, '')
      }

      const excelData = expenses.map((expense: Expense) => ({
        'ID': expense.id,
        'Descripción': expense.description,
        'Monto': expense.amount,
        'Monto Formateado': formatCurrency(expense.amount),
        'Categoría': expense.category || 'Sin categoría',
        'Fecha': new Date(expense.date).toLocaleDateString('es-CL'),
        'Comentarios': expense.comments || '',
        'Fecha de Creación': new Date(expense.created_at).toLocaleDateString('es-CL'),
        'Cantidad de Comprobantes': expense.receipt_count || 0,
      }))

      // Create workbook and worksheet
      const ws = XLSX.utils.json_to_sheet(excelData)
      const wb = XLSX.utils.book_new()
      XLSX.utils.book_append_sheet(wb, ws, 'Gastos')

      // Set column widths
      const colWidths = [
        { wch: 36 }, // ID
        { wch: 30 }, // Descripción
        { wch: 15 }, // Monto
        { wch: 20 }, // Monto Formateado
        { wch: 20 }, // Categoría
        { wch: 15 }, // Fecha
        { wch: 40 }, // Comentarios
        { wch: 20 }, // Fecha de Creación
        { wch: 20 }, // Cantidad de Comprobantes
      ]
      ws['!cols'] = colWidths

      // Generate filename with current date
      const date = new Date().toISOString().split('T')[0]
      const filename = `gastos_${date}.xlsx`

      // Write file
      XLSX.writeFile(wb, filename)

      toast({
        title: 'Éxito',
        description: `Archivo Excel exportado: ${filename}`,
      })
    } catch (error) {
      toast({
        title: 'Error',
        description: 'No se pudo exportar el archivo Excel',
        variant: 'destructive',
      })
    } finally {
      setExporting(false)
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Gestión de Gastos</h1>
          <p className="text-muted-foreground mt-2">
            Administra los gastos de tus construcciones
          </p>
        </div>
        <div className="flex gap-2">
          <Button
            variant="outline"
            onClick={handleExportToExcel}
            disabled={exporting}
          >
            <Download className="mr-2 h-4 w-4" />
            {exporting ? 'Exportando...' : 'Exportar a Excel'}
          </Button>
          <Button onClick={() => setIsDialogOpen(true)}>
            <Plus className="mr-2 h-4 w-4" />
            Nuevo Gasto
          </Button>
        </div>
      </div>

      <ExpensesTable onEdit={handleEdit} />

      <ExpenseDialog
        open={isDialogOpen}
        onClose={handleClose}
        expense={editingExpense}
      />
    </div>
  )
}


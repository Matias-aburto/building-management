'use client'

import { useState, useEffect } from 'react'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import {
  createExpense,
  updateExpense,
  type Expense,
} from '@/lib/api'
import { EXPENSE_CATEGORIES } from '@/lib/constants'
import { useToast } from '@/components/ui/use-toast'

interface ExpenseDialogProps {
  open: boolean
  onClose: () => void
  expense?: Expense | null
}

export function ExpenseDialog({
  open,
  onClose,
  expense,
}: ExpenseDialogProps) {
  const [loading, setLoading] = useState(false)
  const [formData, setFormData] = useState({
    description: '',
    amount: '',
    category: '',
    date: new Date().toISOString().split('T')[0],
    comments: '',
  })
  const { toast } = useToast()

  useEffect(() => {
    if (expense) {
      // Formatear el monto sin decimales si son .00
      const amountValue = expense.amount % 1 === 0 
        ? expense.amount.toString().split('.')[0]
        : expense.amount.toString()
      
      setFormData({
        description: expense.description,
        amount: amountValue,
        category: expense.category || 'none',
        date: expense.date.split('T')[0],
        comments: expense.comments || '',
      })
    } else {
      setFormData({
        description: '',
        amount: '',
        category: 'none',
        date: new Date().toISOString().split('T')[0],
        comments: '',
      })
    }
  }, [expense, open])

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setLoading(true)

    try {
      if (expense) {
        await updateExpense(expense.id, {
          description: formData.description,
          amount: parseFloat(formData.amount),
          category: formData.category === 'none' ? undefined : formData.category || undefined,
          date: formData.date,
          comments: formData.comments || undefined,
        })
        toast({
          title: 'Éxito',
          description: 'Gasto actualizado correctamente',
        })
      } else {
        await createExpense({
          description: formData.description,
          amount: parseFloat(formData.amount),
          category: formData.category === 'none' ? undefined : formData.category || undefined,
          date: formData.date,
          comments: formData.comments || undefined,
        })
        toast({
          title: 'Éxito',
          description: 'Gasto creado correctamente',
        })
      }
      onClose()
      window.location.reload()
    } catch (error) {
      toast({
        title: 'Error',
        description: expense
          ? 'No se pudo actualizar el gasto'
          : 'No se pudo crear el gasto',
        variant: 'destructive',
      })
    } finally {
      setLoading(false)
    }
  }

  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent className="sm:max-w-[425px]">
        <DialogHeader>
          <DialogTitle>
            {expense ? 'Editar Gasto' : 'Nuevo Gasto'}
          </DialogTitle>
          <DialogDescription>
            {expense
              ? 'Modifica la información del gasto'
              : 'Completa los datos del nuevo gasto'}
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={handleSubmit}>
          <div className="grid gap-4 py-4">
            <div className="grid gap-2">
              <Label htmlFor="description">Descripción *</Label>
              <Input
                id="description"
                value={formData.description}
                onChange={(e) =>
                  setFormData({ ...formData, description: e.target.value })
                }
                required
              />
            </div>
            <div className="grid gap-2">
              <Label htmlFor="amount">Monto *</Label>
              <Input
                id="amount"
                type="number"
                step="0.01"
                min="0"
                value={formData.amount}
                onChange={(e) =>
                  setFormData({ ...formData, amount: e.target.value })
                }
                required
              />
            </div>
            <div className="grid gap-2">
              <Label htmlFor="category">Categoría</Label>
              <Select
                value={formData.category || undefined}
                onValueChange={(value) =>
                  setFormData({ ...formData, category: value === 'none' ? '' : value })
                }
              >
                <SelectTrigger id="category">
                  <SelectValue placeholder="Selecciona una categoría" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="none">Sin categoría</SelectItem>
                  {EXPENSE_CATEGORIES.map((category) => (
                    <SelectItem key={category} value={category}>
                      {category}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="grid gap-2">
              <Label htmlFor="date">Fecha *</Label>
              <Input
                id="date"
                type="date"
                value={formData.date}
                onChange={(e) =>
                  setFormData({ ...formData, date: e.target.value })
                }
                required
              />
            </div>
            <div className="grid gap-2">
              <Label htmlFor="comments">Comentarios</Label>
              <Textarea
                id="comments"
                value={formData.comments}
                onChange={(e) =>
                  setFormData({ ...formData, comments: e.target.value })
                }
                placeholder="Agrega notas o comentarios sobre este gasto..."
                rows={3}
              />
            </div>
          </div>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={onClose}>
              Cancelar
            </Button>
            <Button type="submit" disabled={loading}>
              {loading ? 'Guardando...' : expense ? 'Actualizar' : 'Crear'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}


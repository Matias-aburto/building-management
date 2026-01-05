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
import {
  createMaterial,
  updateMaterial,
  type Material,
} from '@/lib/api'
import { useToast } from '@/components/ui/use-toast'

interface MaterialDialogProps {
  open: boolean
  onClose: () => void
  material?: Material | null
}

export function MaterialDialog({
  open,
  onClose,
  material,
}: MaterialDialogProps) {
  const [loading, setLoading] = useState(false)
  const [formData, setFormData] = useState({
    description: '',
    quantity: '',
    unit_price: '',
  })
  const { toast } = useToast()

  useEffect(() => {
    if (material) {
      setFormData({
        description: material.description,
        quantity: material.quantity.toString(),
        unit_price: material.unit_price.toString(),
      })
    } else {
      setFormData({
        description: '',
        quantity: '',
        unit_price: '',
      })
    }
  }, [material, open])

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setLoading(true)

    try {
      if (material) {
        await updateMaterial(material.id, {
          description: formData.description,
          quantity: parseFloat(formData.quantity),
          unit_price: parseFloat(formData.unit_price),
        })
        toast({
          title: 'Éxito',
          description: 'Material actualizado correctamente',
        })
      } else {
        await createMaterial({
          description: formData.description,
          quantity: parseFloat(formData.quantity),
          unit_price: parseFloat(formData.unit_price),
        })
        toast({
          title: 'Éxito',
          description: 'Material creado correctamente',
        })
      }
      onClose()
      window.location.reload()
    } catch (error) {
      toast({
        title: 'Error',
        description: material
          ? 'No se pudo actualizar el material'
          : 'No se pudo crear el material',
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
            {material ? 'Editar Material' : 'Nuevo Material'}
          </DialogTitle>
          <DialogDescription>
            {material
              ? 'Modifica la información del material'
              : 'Completa los datos del nuevo material'}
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
              <Label htmlFor="quantity">Cantidad *</Label>
              <Input
                id="quantity"
                type="number"
                step="0.01"
                min="0"
                value={formData.quantity}
                onChange={(e) =>
                  setFormData({ ...formData, quantity: e.target.value })
                }
                required
              />
            </div>
            <div className="grid gap-2">
              <Label htmlFor="unit_price">Precio Unitario *</Label>
              <Input
                id="unit_price"
                type="number"
                step="0.01"
                min="0"
                value={formData.unit_price}
                onChange={(e) =>
                  setFormData({ ...formData, unit_price: e.target.value })
                }
                required
              />
            </div>
          </div>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={onClose}>
              Cancelar
            </Button>
            <Button type="submit" disabled={loading}>
              {loading ? 'Guardando...' : material ? 'Actualizar' : 'Crear'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}


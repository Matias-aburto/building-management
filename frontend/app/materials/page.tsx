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
import { Input } from '@/components/ui/input'
import { Edit, Trash2, Plus, Search, Loader2, ChevronLeft, ChevronRight, Sparkles } from 'lucide-react'
import { getMaterials, deleteMaterial, type Material } from '@/lib/api'
import { useToast } from '@/components/ui/use-toast'
import { MaterialDialog } from '@/components/material-dialog'
import { AIMaterialUpload } from '@/components/ai-material-upload'

function formatCurrency(amount: number) {
  const formatter = new Intl.NumberFormat('es-CL', {
    style: 'currency',
    currency: 'CLP',
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  })
  
  let formatted = formatter.format(amount)
  
  if (!formatted.includes('.')) {
    const parts = amount.toString().split('.')
    const integerPart = parts[0]
    const formattedInteger = integerPart.replace(/\B(?=(\d{3})+(?!\d))/g, '.')
    formatted = `$${formattedInteger}`
  }
  
  return formatted.replace(/\s/g, '')
}

export default function MaterialsPage() {
  const [materials, setMaterials] = useState<Material[]>([])
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')
  const [currentPage, setCurrentPage] = useState(1)
  const [pagination, setPagination] = useState({
    page: 1,
    limit: 15,
    total: 0,
    totalPages: 0,
  })
  const [isDialogOpen, setIsDialogOpen] = useState(false)
  const [isAIDialogOpen, setIsAIDialogOpen] = useState(false)
  const [editingMaterial, setEditingMaterial] = useState<Material | null>(null)
  const { toast } = useToast()

  const fetchMaterials = async (page: number = 1, searchTerm: string = '') => {
    try {
      setLoading(true)
      const response = await getMaterials(page, 15, searchTerm || undefined)
      setMaterials(response.data)
      setPagination(response.pagination)
    } catch (error) {
      toast({
        title: 'Error',
        description: 'No se pudieron cargar los materiales',
        variant: 'destructive',
      })
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchMaterials(currentPage, search)
  }, [currentPage])

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault()
    setCurrentPage(1)
    fetchMaterials(1, search)
  }

  const handleDelete = async (id: string) => {
    if (!confirm('¿Estás seguro de que quieres eliminar este material?')) {
      return
    }

    try {
      await deleteMaterial(id)
      toast({
        title: 'Éxito',
        description: 'Material eliminado correctamente',
      })
      fetchMaterials(currentPage, search)
    } catch (error) {
      toast({
        title: 'Error',
        description: 'No se pudo eliminar el material',
        variant: 'destructive',
      })
    }
  }

  const handleEdit = (material: Material) => {
    setEditingMaterial(material)
    setIsDialogOpen(true)
  }

  const handleClose = () => {
    setIsDialogOpen(false)
    setEditingMaterial(null)
  }

  const handleCreate = () => {
    setEditingMaterial(null)
    setIsDialogOpen(true)
  }

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Materiales</h1>
          <p className="text-muted-foreground mt-2">
            Gestión de inventario de materiales
          </p>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" onClick={() => setIsAIDialogOpen(true)}>
            <Sparkles className="mr-2 h-4 w-4" />
            Cargar con IA
          </Button>
          <Button onClick={handleCreate}>
            <Plus className="mr-2 h-4 w-4" />
            Nuevo Material
          </Button>
        </div>
      </div>

      <div className="flex gap-4">
        <form onSubmit={handleSearch} className="flex-1">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input
              placeholder="Buscar por descripción..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="pl-10"
            />
          </div>
        </form>
        <Button type="submit" onClick={handleSearch}>
          Buscar
        </Button>
      </div>

      {loading ? (
        <div className="flex justify-center items-center py-10">
          <Loader2 className="h-8 w-8 animate-spin" />
        </div>
      ) : materials.length === 0 ? (
        <div className="text-center py-10 text-muted-foreground">
          {search ? 'No se encontraron materiales' : 'No hay materiales registrados. Crea tu primer material para comenzar.'}
        </div>
      ) : (
        <>
          <div className="rounded-md border">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Descripción</TableHead>
                  <TableHead className="text-right">Cantidad</TableHead>
                  <TableHead className="text-right">Precio Unitario</TableHead>
                  <TableHead className="text-right">Total</TableHead>
                  <TableHead className="text-right">Acciones</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {materials.map((material) => {
                  const total = material.quantity * material.unit_price
                  return (
                    <TableRow key={material.id}>
                      <TableCell className="font-medium">
                        {material.description}
                      </TableCell>
                      <TableCell className="text-right">
                        {material.quantity.toLocaleString('es-CL')}
                      </TableCell>
                      <TableCell className="text-right">
                        {formatCurrency(material.unit_price)}
                      </TableCell>
                      <TableCell className="text-right font-semibold">
                        {formatCurrency(total)}
                      </TableCell>
                      <TableCell className="text-right">
                        <div className="flex justify-end gap-2">
                          <Button
                            variant="ghost"
                            size="icon"
                            onClick={() => handleEdit(material)}
                          >
                            <Edit className="h-4 w-4" />
                          </Button>
                          <Button
                            variant="ghost"
                            size="icon"
                            onClick={() => handleDelete(material.id)}
                          >
                            <Trash2 className="h-4 w-4 text-destructive" />
                          </Button>
                        </div>
                      </TableCell>
                    </TableRow>
                  )
                })}
              </TableBody>
            </Table>
          </div>

          {pagination.totalPages > 1 && (
            <div className="flex items-center justify-between">
              <div className="text-sm text-muted-foreground">
                Mostrando {((currentPage - 1) * pagination.limit) + 1} a{' '}
                {Math.min(currentPage * pagination.limit, pagination.total)} de{' '}
                {pagination.total} materiales
              </div>
              <div className="flex gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                  disabled={currentPage === 1}
                >
                  <ChevronLeft className="h-4 w-4 mr-1" />
                  Anterior
                </Button>
                <div className="flex items-center gap-1">
                  {Array.from({ length: pagination.totalPages }, (_, i) => i + 1)
                    .filter((page) => {
                      // Mostrar primera, última, actual y adyacentes
                      return (
                        page === 1 ||
                        page === pagination.totalPages ||
                        Math.abs(page - currentPage) <= 1
                      )
                    })
                    .map((page, index, array) => {
                      // Agregar elipsis si hay gap
                      const showEllipsis = index > 0 && array[index] - array[index - 1] > 1
                      return (
                        <div key={page} className="flex items-center gap-1">
                          {showEllipsis && <span className="px-2">...</span>}
                          <Button
                            variant={currentPage === page ? 'default' : 'outline'}
                            size="sm"
                            onClick={() => setCurrentPage(page)}
                            className="min-w-[40px]"
                          >
                            {page}
                          </Button>
                        </div>
                      )
                    })}
                </div>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() =>
                    setCurrentPage((p) => Math.min(pagination.totalPages, p + 1))
                  }
                  disabled={currentPage === pagination.totalPages}
                >
                  Siguiente
                  <ChevronRight className="h-4 w-4 ml-1" />
                </Button>
              </div>
            </div>
          )}
        </>
      )}

      <MaterialDialog
        open={isDialogOpen}
        onClose={handleClose}
        material={editingMaterial}
      />
      <AIMaterialUpload
        open={isAIDialogOpen}
        onClose={() => setIsAIDialogOpen(false)}
        onMaterialsAdded={() => {
          fetchMaterials(currentPage, search)
        }}
      />
    </div>
  )
}


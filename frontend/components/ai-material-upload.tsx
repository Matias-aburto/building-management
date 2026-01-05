'use client'

import { useState } from 'react'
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
import { processMaterialImage, type ProcessedMaterial, createMaterial, type ProcessImageResponse } from '@/lib/api'
import { API_URL } from '@/lib/utils'
import { useToast } from '@/components/ui/use-toast'
import { Loader2, Upload, X, Check } from 'lucide-react'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'

interface AIMaterialUploadProps {
  open: boolean
  onClose: () => void
  onMaterialsAdded: () => void
}

function formatCurrency(amount: number | null) {
  if (amount === null) return 'N/A'
  const formatter = new Intl.NumberFormat('es-CL', {
    style: 'currency',
    currency: 'CLP',
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  })
  return formatter.format(amount).replace(/\s/g, '')
}

export function AIMaterialUpload({
  open,
  onClose,
  onMaterialsAdded,
}: AIMaterialUploadProps) {
  const [file, setFile] = useState<File | null>(null)
  const [preview, setPreview] = useState<string | null>(null)
  const [processing, setProcessing] = useState(false)
  const [materials, setMaterials] = useState<ProcessedMaterial[]>([])
  const [saving, setSaving] = useState(false)
  const [savedMaterials, setSavedMaterials] = useState<Set<number>>(new Set())
  const [analysisId, setAnalysisId] = useState<string | null>(null)
  const [imageUrl, setImageUrl] = useState<string | null>(null)
  const { toast } = useToast()

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const selectedFile = e.target.files?.[0]
    if (selectedFile) {
      setFile(selectedFile)
      const reader = new FileReader()
      reader.onloadend = () => {
        setPreview(reader.result as string)
      }
      reader.readAsDataURL(selectedFile)
      setMaterials([])
      setSavedMaterials(new Set())
    }
  }

  const handleProcess = async () => {
    if (!file) return

    try {
      setProcessing(true)
      const result: ProcessImageResponse = await processMaterialImage(file)
      setMaterials(result.materials)
      setAnalysisId(result.analysisId || null)
      // Build the image URL using the analysisId
      const baseUrl = API_URL || 'http://localhost:3001'
      if (result.analysisId) {
        setImageUrl(`${baseUrl}/api/materials-ai/${result.analysisId}/image`)
      } else if (result.imageUrl) {
        // Fallback: use the imageUrl from response if analysisId is not available
        setImageUrl(result.imageUrl.startsWith('http') ? result.imageUrl : `${baseUrl}${result.imageUrl}`)
      } else {
        setImageUrl(null)
      }

      if (result.materials.length === 0) {
        toast({
          title: 'Sin materiales detectados',
          description: 'No se encontraron materiales en la imagen. Puedes revisar la imagen y agregar materiales manualmente.',
          variant: 'destructive',
        })
      } else {
        toast({
          title: 'Éxito',
          description: `Se detectaron ${result.materials.length} material(es)`,
        })
      }
    } catch (error: any) {
      toast({
        title: 'Error',
        description: error.message || 'Error al procesar la imagen',
        variant: 'destructive',
      })
    } finally {
      setProcessing(false)
    }
  }

  const handleSaveMaterial = async (material: ProcessedMaterial, index: number) => {
    try {
      setSaving(true)
      await createMaterial({
        description: material.description,
        quantity: material.quantity,
        unit_price: material.unit_price || 0,
      })
      setSavedMaterials(new Set([...savedMaterials, index]))
      toast({
        title: 'Éxito',
        description: 'Material guardado correctamente',
      })
    } catch (error) {
      toast({
        title: 'Error',
        description: 'No se pudo guardar el material',
        variant: 'destructive',
      })
    } finally {
      setSaving(false)
    }
  }

  const handleSaveAll = async () => {
    try {
      setSaving(true)
      const unsavedMaterials = materials.filter(
        (_, index) => !savedMaterials.has(index)
      )

      for (const material of unsavedMaterials) {
        await createMaterial({
          description: material.description,
          quantity: material.quantity,
          unit_price: material.unit_price || 0,
        })
      }

      setSavedMaterials(new Set(materials.map((_, i) => i)))
      toast({
        title: 'Éxito',
        description: 'Todos los materiales guardados correctamente',
      })
      onMaterialsAdded()
      handleClose()
    } catch (error) {
      toast({
        title: 'Error',
        description: 'No se pudieron guardar todos los materiales',
        variant: 'destructive',
      })
    } finally {
      setSaving(false)
    }
  }

  const handleClose = () => {
    setFile(null)
    setPreview(null)
    setMaterials([])
    setSavedMaterials(new Set())
    setAnalysisId(null)
    setImageUrl(null)
    onClose()
  }

  const allSaved = materials.length > 0 && savedMaterials.size === materials.length

  return (
    <Dialog open={open} onOpenChange={handleClose}>
      <DialogContent className="sm:max-w-[700px] max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Cargar Materiales con IA</DialogTitle>
          <DialogDescription>
            Sube una foto de materiales y la IA extraerá la información automáticamente
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4">
          <div className="grid gap-2">
            <Label htmlFor="image">Imagen</Label>
            <div className="flex items-center gap-2">
              <Input
                id="image"
                type="file"
                accept="image/*"
                onChange={handleFileChange}
                className="flex-1"
              />
              {file && (
                <Button
                  variant="outline"
                  size="icon"
                  onClick={() => {
                    setFile(null)
                    setPreview(null)
                    setMaterials([])
                    setSavedMaterials(new Set())
                  }}
                >
                  <X className="h-4 w-4" />
                </Button>
              )}
            </div>
          </div>

          {preview && (
            <div className="space-y-2">
              <Label>Vista previa</Label>
              <div className="border rounded-md p-2">
                <img
                  src={preview}
                  alt="Preview"
                  className="max-h-48 w-auto mx-auto"
                />
              </div>
              <Button
                onClick={handleProcess}
                disabled={processing}
                className="w-full"
              >
                {processing ? (
                  <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    Procesando con IA...
                  </>
                ) : (
                  <>
                    <Upload className="mr-2 h-4 w-4" />
                    Procesar Imagen
                  </>
                )}
              </Button>
            </div>
          )}

          {(materials.length > 0 || imageUrl) && (
            <div className="space-y-2">
              <div className="flex justify-between items-center">
                <Label>
                  {materials.length > 0 
                    ? `Materiales detectados (${materials.length})`
                    : 'Imagen procesada'}
                </Label>
                <div className="flex gap-2">
                  {imageUrl && (
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => window.open(imageUrl, '_blank')}
                    >
                      Ver Imagen
                    </Button>
                  )}
                  <Button
                    onClick={handleSaveAll}
                    disabled={saving || allSaved}
                    size="sm"
                  >
                    {allSaved ? (
                      <>
                        <Check className="mr-2 h-4 w-4" />
                        Todos guardados
                      </>
                    ) : saving ? (
                      <>
                        <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                        Guardando...
                      </>
                    ) : (
                      'Guardar todos'
                    )}
                  </Button>
                </div>
              </div>
              <div className="border rounded-md">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Descripción</TableHead>
                      <TableHead className="text-right">Cantidad</TableHead>
                      <TableHead className="text-right">Precio Unitario</TableHead>
                      <TableHead className="text-right">Total</TableHead>
                      <TableHead className="text-right">Acción</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {materials.map((material, index) => {
                      const total = material.quantity * (material.unit_price || 0)
                      const isSaved = savedMaterials.has(index)
                      return (
                        <TableRow key={index}>
                          <TableCell className="font-medium">
                            {material.description}
                          </TableCell>
                          <TableCell className="text-right">
                            {material.quantity.toLocaleString('es-CL')}
                          </TableCell>
                          <TableCell className="text-right">
                            {formatCurrency(material.unit_price)}
                          </TableCell>
                          <TableCell className="text-right">
                            {formatCurrency(total)}
                          </TableCell>
                          <TableCell className="text-right">
                            {isSaved ? (
                              <span className="text-sm text-green-600 flex items-center justify-end gap-1">
                                <Check className="h-4 w-4" />
                                Guardado
                              </span>
                            ) : (
                              <Button
                                variant="outline"
                                size="sm"
                                onClick={() => handleSaveMaterial(material, index)}
                                disabled={saving}
                              >
                                Guardar
                              </Button>
                            )}
                          </TableCell>
                        </TableRow>
                      )
                    })}
                  </TableBody>
                </Table>
              </div>
              {materials.length === 0 && imageUrl && (
                <div className="text-sm text-muted-foreground p-4 border rounded-md bg-muted/50">
                  <p className="mb-2">No se detectaron materiales automáticamente.</p>
                  <p>Puedes revisar la imagen haciendo clic en "Ver Imagen" y luego agregar los materiales manualmente usando el botón "Nuevo Material".</p>
                </div>
              )}
            </div>
          )}
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={handleClose}>
            Cerrar
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}


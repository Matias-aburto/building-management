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
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import {
  getExpense,
  uploadReceipt,
  uploadMultipleReceipts,
  deleteReceipt,
  getReceiptUrl,
  type Expense,
  type Receipt,
} from '@/lib/api'
import { useToast } from '@/components/ui/use-toast'
import { Upload, Trash2, Download, Loader2 } from 'lucide-react'
import { format } from 'date-fns'

interface ReceiptsDialogProps {
  open: boolean
  onClose: () => void
  expense: Expense
  onUpdate: () => void
}

export function ReceiptsDialog({
  open,
  onClose,
  expense,
  onUpdate,
}: ReceiptsDialogProps) {
  const [receipts, setReceipts] = useState<Receipt[]>([])
  const [loading, setLoading] = useState(false)
  const [uploading, setUploading] = useState(false)
  const [files, setFiles] = useState<File[]>([])
  const { toast } = useToast()

  useEffect(() => {
    if (open && expense) {
      fetchReceipts()
    }
  }, [open, expense])

  const fetchReceipts = async () => {
    try {
      setLoading(true)
      const expenseData = await getExpense(expense.id)
      setReceipts(expenseData.receipts || [])
    } catch (error) {
      toast({
        title: 'Error',
        description: 'No se pudieron cargar los comprobantes',
        variant: 'destructive',
      })
    } finally {
      setLoading(false)
    }
  }

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files.length > 0) {
      const selectedFiles = Array.from(e.target.files)
      setFiles(selectedFiles)
    }
  }

  const handleUpload = async () => {
    if (files.length === 0) {
      toast({
        title: 'Error',
        description: 'Selecciona al menos un archivo',
        variant: 'destructive',
      })
      return
    }

    try {
      setUploading(true)
      
      // Upload all files at once using the multiple upload endpoint
      await uploadMultipleReceipts(expense.id, files)
      
      toast({
        title: 'Éxito',
        description: `${files.length} comprobante(s) cargado(s) correctamente`,
      })
      setFiles([])
      // Reset file input
      const fileInput = document.getElementById('file') as HTMLInputElement
      if (fileInput) {
        fileInput.value = ''
      }
      fetchReceipts()
      onUpdate()
    } catch (error) {
      toast({
        title: 'Error',
        description: 'No se pudieron cargar algunos comprobantes',
        variant: 'destructive',
      })
    } finally {
      setUploading(false)
    }
  }

  const handleRemoveFile = (index: number) => {
    setFiles(files.filter((_, i) => i !== index))
  }

  const handleDelete = async (id: string) => {
    if (!confirm('¿Estás seguro de que quieres eliminar este comprobante?')) {
      return
    }

    try {
      await deleteReceipt(id)
      toast({
        title: 'Éxito',
        description: 'Comprobante eliminado correctamente',
      })
      fetchReceipts()
      onUpdate()
    } catch (error) {
      toast({
        title: 'Error',
        description: 'No se pudo eliminar el comprobante',
        variant: 'destructive',
      })
    }
  }

  const handleDownload = async (receipt: Receipt) => {
    try {
      const url = await getReceiptUrl(receipt.id)
      window.open(url, '_blank')
    } catch (error) {
      toast({
        title: 'Error',
        description: 'No se pudo descargar el comprobante',
        variant: 'destructive',
      })
    }
  }

  const formatFileSize = (bytes: number) => {
    if (bytes === 0) return '0 Bytes'
    const k = 1024
    const sizes = ['Bytes', 'KB', 'MB', 'GB']
    const i = Math.floor(Math.log(bytes) / Math.log(k))
    return Math.round(bytes / Math.pow(k, i) * 100) / 100 + ' ' + sizes[i]
  }

  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent className="sm:max-w-[600px]">
        <DialogHeader>
          <DialogTitle>Comprobantes - {expense.description}</DialogTitle>
          <DialogDescription>
            Gestiona los comprobantes asociados a este gasto
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4">
          <div className="border rounded-lg p-4 space-y-4">
            <div className="grid gap-2">
              <Label htmlFor="file">Cargar Comprobantes (múltiples archivos)</Label>
              <div className="flex gap-2">
                <Input
                  id="file"
                  type="file"
                  onChange={handleFileChange}
                  accept="image/*,.pdf"
                  multiple
                  className="flex-1"
                />
                <Button
                  onClick={handleUpload}
                  disabled={files.length === 0 || uploading}
                  type="button"
                >
                  {uploading ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin mr-2" />
                      Subiendo...
                    </>
                  ) : (
                    <>
                      <Upload className="h-4 w-4 mr-2" />
                      Subir {files.length > 0 ? `(${files.length})` : ''}
                    </>
                  )}
                </Button>
              </div>
              {files.length > 0 && (
                <div className="mt-2 space-y-2">
                  <p className="text-sm text-muted-foreground">
                    Archivos seleccionados ({files.length}):
                  </p>
                  <div className="space-y-1">
                    {files.map((file, index) => (
                      <div
                        key={index}
                        className="flex items-center justify-between p-2 bg-muted rounded-md text-sm"
                      >
                        <span className="truncate flex-1">{file.name}</span>
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => handleRemoveFile(index)}
                          className="ml-2 h-6 w-6 p-0"
                        >
                          <Trash2 className="h-3 w-3" />
                        </Button>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>

          {loading ? (
            <div className="flex justify-center py-4">
              <Loader2 className="h-6 w-6 animate-spin" />
            </div>
          ) : receipts.length === 0 ? (
            <div className="text-center py-8 text-muted-foreground">
              No hay comprobantes cargados
            </div>
          ) : (
            <div className="border rounded-lg">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Nombre</TableHead>
                    <TableHead>Tamaño</TableHead>
                    <TableHead>Fecha</TableHead>
                    <TableHead className="text-right">Acciones</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {receipts.map((receipt) => (
                    <TableRow key={receipt.id}>
                      <TableCell className="font-medium">
                        {receipt.original_name}
                      </TableCell>
                      <TableCell>{formatFileSize(receipt.file_size)}</TableCell>
                      <TableCell>
                        {format(
                          new Date(receipt.created_at),
                          'dd/MM/yyyy HH:mm'
                        )}
                      </TableCell>
                      <TableCell className="text-right">
                        <div className="flex justify-end gap-2">
                          <Button
                            variant="ghost"
                            size="icon"
                            onClick={() => handleDownload(receipt)}
                          >
                            <Download className="h-4 w-4" />
                          </Button>
                          <Button
                            variant="ghost"
                            size="icon"
                            onClick={() => handleDelete(receipt.id)}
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
          )}
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={onClose}>
            Cerrar
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}


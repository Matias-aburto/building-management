'use client'

import { useState, useEffect } from 'react'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { getRepositoryFiles, type Receipt } from '@/lib/api'
import { API_URL } from '@/lib/utils'
import { Loader2, FileText, Image as ImageIcon, Download, Eye, Calendar } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { format } from 'date-fns'
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog'

function formatFileSize(bytes: number) {
  if (bytes === 0) return '0 Bytes'
  const k = 1024
  const sizes = ['Bytes', 'KB', 'MB', 'GB']
  const i = Math.floor(Math.log(bytes) / Math.log(k))
  return Math.round(bytes / Math.pow(k, i) * 100) / 100 + ' ' + sizes[i]
}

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

function getFileIcon(mimeType: string) {
  if (mimeType?.startsWith('image/')) {
    return ImageIcon
  }
  return FileText
}

function canPreview(mimeType: string) {
  return mimeType?.startsWith('image/') || mimeType === 'application/pdf'
}

export default function RepositoryPage() {
  const [files, setFiles] = useState<Receipt[]>([])
  const [loading, setLoading] = useState(true)
  const [previewFile, setPreviewFile] = useState<{ url: string; mimeType: string; fileName: string } | null>(null)
  const [loadingPreview, setLoadingPreview] = useState(false)

  useEffect(() => {
    fetchFiles()
  }, [])

  const fetchFiles = async () => {
    try {
      setLoading(true)
      const data = await getRepositoryFiles()
      setFiles(data)
    } catch (error) {
      console.error('Error fetching files:', error)
    } finally {
      setLoading(false)
    }
  }

  const handlePreview = async (file: Receipt) => {
    if (!canPreview(file.mime_type)) {
      // Si no se puede previsualizar, descargar directamente
      handleDownload(file)
      return
    }

    try {
      setLoadingPreview(true)
      // Use direct backend URL instead of presigned URL
      const url = `${API_URL}/api/repository/${file.id}/preview`
      setPreviewFile({
        url,
        mimeType: file.mime_type,
        fileName: file.original_name,
      })
    } catch (error) {
      console.error('Error loading preview:', error)
    } finally {
      setLoadingPreview(false)
    }
  }

  const handleDownload = async (file: Receipt) => {
    try {
      const preview = await getFilePreview(file.id)
      const link = document.createElement('a')
      link.href = preview.url
      link.download = file.original_name
      link.target = '_blank'
      document.body.appendChild(link)
      link.click()
      document.body.removeChild(link)
    } catch (error) {
      console.error('Error downloading file:', error)
    }
  }

  if (loading) {
    return (
      <div className="flex justify-center items-center h-full">
        <Loader2 className="h-8 w-8 animate-spin" />
      </div>
    )
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">Repositorio de Archivos</h1>
        <p className="text-muted-foreground">
          Todos los comprobantes y documentos cargados
        </p>
      </div>

      {files.length === 0 ? (
        <Card>
          <CardContent className="py-10">
            <div className="text-center text-muted-foreground">
              No hay archivos en el repositorio
            </div>
          </CardContent>
        </Card>
      ) : (
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {files.map((file) => {
            const FileIcon = getFileIcon(file.mime_type)
            const canPreviewFile = canPreview(file.mime_type)

            return (
              <Card 
                key={file.id} 
                className="overflow-hidden cursor-pointer hover:shadow-md transition-shadow"
                onDoubleClick={() => handlePreview(file)}
              >
                <CardHeader className="pb-3">
                  <div className="flex items-start justify-between">
                    <FileIcon className="h-8 w-8 text-muted-foreground flex-shrink-0" />
                    <div className="flex gap-1">
                      {canPreviewFile && (
                        <Button
                          variant="ghost"
                          size="icon"
                          className="h-8 w-8"
                          onClick={(e) => {
                            e.stopPropagation()
                            handlePreview(file)
                          }}
                          disabled={loadingPreview}
                        >
                          <Eye className="h-4 w-4" />
                        </Button>
                      )}
                      <Button
                        variant="ghost"
                        size="icon"
                        className="h-8 w-8"
                        onClick={(e) => {
                          e.stopPropagation()
                          handleDownload(file)
                        }}
                      >
                        <Download className="h-4 w-4" />
                      </Button>
                    </div>
                  </div>
                  <CardTitle className="text-sm font-medium line-clamp-2 mt-2">
                    {file.original_name}
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-2">
                  <div className="text-xs text-muted-foreground">
                    <div className="flex items-center gap-1 mb-1">
                      <Calendar className="h-3 w-3" />
                      {format(new Date(file.created_at), 'dd/MM/yyyy')}
                    </div>
                    <div>{formatFileSize(file.file_size)}</div>
                  </div>
                  {file.expense_description && (
                    <div className="pt-2 border-t">
                      <div className="text-xs font-medium mb-1">Gasto asociado:</div>
                      <div className="text-xs text-muted-foreground line-clamp-1">
                        {file.expense_description}
                      </div>
                      {file.expense_amount && (
                        <div className="text-xs font-semibold mt-1">
                          {formatCurrency(file.expense_amount)}
                        </div>
                      )}
                    </div>
                  )}
                </CardContent>
              </Card>
            )
          })}
        </div>
      )}

      {/* Preview Dialog */}
      <Dialog open={!!previewFile} onOpenChange={() => setPreviewFile(null)}>
        <DialogContent className="max-w-4xl max-h-[90vh] overflow-auto">
          <DialogHeader>
            <DialogTitle>{previewFile?.fileName}</DialogTitle>
            <DialogDescription>
              Vista previa del archivo
            </DialogDescription>
          </DialogHeader>
          {previewFile && (
            <div className="mt-4">
              {previewFile.mimeType.startsWith('image/') ? (
                <img
                  src={previewFile.url}
                  alt={previewFile.fileName}
                  className="w-full h-auto rounded-lg"
                />
              ) : previewFile.mimeType === 'application/pdf' ? (
                <iframe
                  src={previewFile.url}
                  className="w-full h-[600px] rounded-lg border"
                  title={previewFile.fileName}
                />
              ) : (
                <div className="text-center py-10 text-muted-foreground">
                  Vista previa no disponible para este tipo de archivo
                </div>
              )}
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  )
}


import { API_URL } from './utils'

export interface Expense {
  id: string
  description: string
  amount: number
  category: string | null
  date: string
  comments: string | null
  created_at: string
  updated_at: string
  receipt_count?: number
  receipts?: Receipt[]
}

export interface Receipt {
  id: string
  expense_id: string
  file_name: string
  original_name: string
  file_size: number
  mime_type: string
  minio_path: string
  created_at: string
  expense_description?: string
  expense_amount?: number
  expense_date?: string
  expense_category?: string | null
}

export interface Statistics {
  total: number
  totalExpenses: number
  totalReceipts: number
  byCategory: {
    category: string
    count: number
    total: number
  }[]
  byMonth: {
    month: string
    count: number
    total: number
  }[]
}

export async function getExpenses(): Promise<Expense[]> {
  const response = await fetch(`${API_URL}/api/expenses`)
  if (!response.ok) throw new Error('Error fetching expenses')
  return response.json()
}

export async function getExpense(id: string): Promise<Expense> {
  const response = await fetch(`${API_URL}/api/expenses/${id}`)
  if (!response.ok) throw new Error('Error fetching expense')
  return response.json()
}

export async function createExpense(data: {
  description: string
  amount: number
  category?: string
  date: string
  comments?: string
}): Promise<Expense> {
  const response = await fetch(`${API_URL}/api/expenses`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  })
  if (!response.ok) throw new Error('Error creating expense')
  return response.json()
}

export async function updateExpense(
  id: string,
  data: {
    description: string
    amount: number
    category?: string
    date: string
    comments?: string
  }
): Promise<Expense> {
  const response = await fetch(`${API_URL}/api/expenses/${id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  })
  if (!response.ok) throw new Error('Error updating expense')
  return response.json()
}

export async function deleteExpense(id: string): Promise<void> {
  const response = await fetch(`${API_URL}/api/expenses/${id}`, {
    method: 'DELETE',
  })
  if (!response.ok) throw new Error('Error deleting expense')
}

export async function uploadReceipt(
  expenseId: string,
  file: File
): Promise<Receipt> {
  const formData = new FormData()
  formData.append('file', file)
  formData.append('expense_id', expenseId)

  const response = await fetch(`${API_URL}/api/receipts/upload`, {
    method: 'POST',
    body: formData,
  })
  if (!response.ok) throw new Error('Error uploading receipt')
  return response.json()
}

export async function uploadMultipleReceipts(
  expenseId: string,
  files: File[]
): Promise<Receipt[]> {
  const formData = new FormData()
  files.forEach((file) => {
    formData.append('files', file)
  })
  formData.append('expense_id', expenseId)

  const response = await fetch(`${API_URL}/api/receipts/upload-multiple`, {
    method: 'POST',
    body: formData,
  })
  if (!response.ok) throw new Error('Error uploading receipts')
  const data = await response.json()
  return data.receipts || []
}

export async function getReceiptUrl(id: string): Promise<string> {
  const response = await fetch(`${API_URL}/api/receipts/${id}/url`)
  if (!response.ok) throw new Error('Error getting receipt URL')
  const data = await response.json()
  return data.url
}

export async function deleteReceipt(id: string): Promise<void> {
  const response = await fetch(`${API_URL}/api/receipts/${id}`, {
    method: 'DELETE',
  })
  if (!response.ok) throw new Error('Error deleting receipt')
}

export async function getStatistics(): Promise<Statistics> {
  const response = await fetch(`${API_URL}/api/stats`)
  if (!response.ok) throw new Error('Error fetching statistics')
  return response.json()
}

export async function getRepositoryFiles(): Promise<Receipt[]> {
  const response = await fetch(`${API_URL}/api/repository`)
  if (!response.ok) throw new Error('Error fetching repository files')
  return response.json()
}

export async function getFilePreview(id: string): Promise<{ url: string; mimeType: string; fileName: string }> {
  const response = await fetch(`${API_URL}/api/repository/${id}/preview`)
  if (!response.ok) throw new Error('Error getting file preview')
  return response.json()
}

export interface Material {
  id: string
  description: string
  quantity: number
  unit_price: number
  created_at: string
  updated_at: string
}

export interface MaterialsResponse {
  data: Material[]
  pagination: {
    page: number
    limit: number
    total: number
    totalPages: number
  }
}

export async function getMaterials(
  page: number = 1,
  limit: number = 15,
  search?: string
): Promise<MaterialsResponse> {
  const params = new URLSearchParams({
    page: page.toString(),
    limit: limit.toString(),
  })
  if (search) {
    params.append('search', search)
  }
  const response = await fetch(`${API_URL}/api/materials?${params}`)
  if (!response.ok) throw new Error('Error fetching materials')
  return response.json()
}

export async function getMaterial(id: string): Promise<Material> {
  const response = await fetch(`${API_URL}/api/materials/${id}`)
  if (!response.ok) throw new Error('Error fetching material')
  return response.json()
}

export async function createMaterial(data: {
  description: string
  quantity: number
  unit_price: number
}): Promise<Material> {
  const response = await fetch(`${API_URL}/api/materials`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  })
  if (!response.ok) throw new Error('Error creating material')
  return response.json()
}

export async function updateMaterial(
  id: string,
  data: {
    description: string
    quantity: number
    unit_price: number
  }
): Promise<Material> {
  const response = await fetch(`${API_URL}/api/materials/${id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  })
  if (!response.ok) throw new Error('Error updating material')
  return response.json()
}

export async function deleteMaterial(id: string): Promise<void> {
  const response = await fetch(`${API_URL}/api/materials/${id}`, {
    method: 'DELETE',
  })
  if (!response.ok) throw new Error('Error deleting material')
}

export interface ProcessedMaterial {
  description: string
  quantity: number
  unit_price: number | null
}

export interface ProcessImageResponse {
  materials: ProcessedMaterial[]
  rawResponse: string
  analysisId?: string
  imageUrl?: string
}

export interface MaterialAnalysis {
  id: string
  originalName: string
  createdAt: string
  imageUrl: string
  analysisData?: {
    materials: ProcessedMaterial[]
    rawResponse: string
    ocrText?: string
  }
}

export async function processMaterialImage(
  file: File
): Promise<ProcessImageResponse> {
  const formData = new FormData()
  formData.append('image', file)

  const response = await fetch(`${API_URL}/api/materials-ai/process-image`, {
    method: 'POST',
    body: formData,
  })
  if (!response.ok) {
    const error = await response.json()
    throw new Error(error.error || 'Error processing image')
  }
  return response.json()
}

export async function getMaterialAnalysis(id: string): Promise<MaterialAnalysis> {
  const response = await fetch(`${API_URL}/api/materials-ai/${id}`)
  if (!response.ok) throw new Error('Error fetching analysis')
  return response.json()
}

export async function getAllMaterialAnalyses(): Promise<MaterialAnalysis[]> {
  const response = await fetch(`${API_URL}/api/materials-ai`)
  if (!response.ok) throw new Error('Error fetching analyses')
  return response.json()
}

export async function getSettings(): Promise<Record<string, string>> {
  const response = await fetch(`${API_URL}/api/settings`)
  if (!response.ok) throw new Error('Error fetching settings')
  return response.json()
}

export async function getSetting(key: string): Promise<string | null> {
  const response = await fetch(`${API_URL}/api/settings/${key}`)
  if (!response.ok) {
    if (response.status === 404) return null
    throw new Error('Error fetching setting')
  }
  const data = await response.json()
  return data.value
}

export async function saveSetting(key: string, value: string): Promise<void> {
  const response = await fetch(`${API_URL}/api/settings`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ key, value }),
  })
  if (!response.ok) throw new Error('Error saving setting')
}

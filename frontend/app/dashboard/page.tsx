'use client'

import { useState, useEffect } from 'react'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { getStatistics, type Statistics } from '@/lib/api'
import { Loader2, DollarSign, Receipt, TrendingUp, FileText } from 'lucide-react'
import { Doughnut } from 'react-chartjs-2'
import {
  Chart as ChartJS,
  ArcElement,
  Tooltip as ChartTooltip,
  Legend as ChartLegend,
} from 'chart.js'

ChartJS.register(ArcElement, ChartTooltip, ChartLegend)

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

export default function DashboardPage() {
  const [stats, setStats] = useState<Statistics | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    fetchStats()
  }, [])

  const fetchStats = async () => {
    try {
      setLoading(true)
      const data = await getStatistics()
      setStats(data)
    } catch (error) {
      console.error('Error fetching statistics:', error)
    } finally {
      setLoading(false)
    }
  }

  if (loading) {
    return (
      <div className="flex justify-center items-center h-full">
        <Loader2 className="h-8 w-8 animate-spin" />
      </div>
    )
  }

  if (!stats) {
    return (
      <div className="text-center py-10 text-muted-foreground">
        No hay datos disponibles
      </div>
    )
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">Dashboard</h1>
        <p className="text-muted-foreground">
          Resumen de gastos y estadísticas
        </p>
      </div>

      {/* Cards principales */}
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">
              Total Gastado
            </CardTitle>
            <DollarSign className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{formatCurrency(stats.total)}</div>
            <p className="text-xs text-muted-foreground">
              Suma de todos los gastos
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">
              Total Gastos
            </CardTitle>
            <Receipt className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stats.totalExpenses}</div>
            <p className="text-xs text-muted-foreground">
              Cantidad de gastos registrados
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">
              Comprobantes
            </CardTitle>
            <FileText className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stats.totalReceipts}</div>
            <p className="text-xs text-muted-foreground">
              Comprobantes cargados
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">
              Promedio por Gasto
            </CardTitle>
            <TrendingUp className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {stats.totalExpenses > 0
                ? formatCurrency(stats.total / stats.totalExpenses)
                : formatCurrency(0)}
            </div>
            <p className="text-xs text-muted-foreground">
              Promedio de monto por gasto
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Gastos por categoría */}
      <div className="grid gap-4 md:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Gastos por Categoría</CardTitle>
            <CardDescription>
              Distribución de gastos según categoría
            </CardDescription>
          </CardHeader>
          <CardContent>
            {stats.byCategory.length === 0 ? (
              <p className="text-sm text-muted-foreground">
                No hay gastos por categoría
              </p>
            ) : (
              <div className="space-y-4">
                <div className="flex justify-center">
                  <div className="w-full max-w-md">
                    <Doughnut
                      data={{
                        labels: stats.byCategory.map(item => item.category),
                        datasets: [
                          {
                            data: stats.byCategory.map(item => item.total),
                            backgroundColor: [
                              '#3b82f6', // blue (primary)
                              '#64748b', // slate (secondary)
                              '#8b5cf6', // purple (accent)
                              '#10b981', // green
                              '#f59e0b', // amber
                              '#ef4444', // red
                              '#06b6d4', // cyan
                              '#ec4899', // pink
                              '#84cc16', // lime
                              '#f97316', // orange
                            ],
                            borderWidth: 0,
                          },
                        ],
                      }}
                      options={{
                        responsive: true,
                        maintainAspectRatio: true,
                        plugins: {
                          legend: {
                            position: 'bottom',
                            labels: {
                              padding: 15,
                              usePointStyle: true,
                              font: {
                                size: 12,
                              },
                              color: 'hsl(var(--foreground))',
                              generateLabels: (chart) => {
                                const data = chart.data
                                if (data.labels && data.datasets) {
                                  return data.labels.map((label, i) => {
                                    const item = stats.byCategory.find(c => c.category === label)
                                    return {
                                      text: `${label} (${item?.count || 0})`,
                                      fillStyle: data.datasets[0].backgroundColor?.[i] as string,
                                      hidden: false,
                                      index: i,
                                    }
                                  })
                                }
                                return []
                              },
                            },
                          },
                          tooltip: {
                            callbacks: {
                              label: (context) => {
                                const label = context.label || ''
                                const value = context.parsed || 0
                                return `${label}: ${formatCurrency(value)}`
                              },
                            },
                            backgroundColor: 'hsl(var(--background))',
                            titleColor: 'hsl(var(--foreground))',
                            bodyColor: 'hsl(var(--foreground))',
                            borderColor: 'hsl(var(--border))',
                            borderWidth: 1,
                          },
                        },
                        cutout: '60%',
                      }}
                    />
                  </div>
                </div>
                <div className="space-y-2 pt-4 border-t">
                  {stats.byCategory.map((item) => (
                    <div key={item.category} className="flex items-center justify-between text-sm">
                      <span className="text-muted-foreground">{item.category}</span>
                      <span className="font-semibold">{formatCurrency(item.total)}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Gastos por Mes</CardTitle>
            <CardDescription>
              Últimos 6 meses
            </CardDescription>
          </CardHeader>
          <CardContent>
            {stats.byMonth.length === 0 ? (
              <p className="text-sm text-muted-foreground">
                No hay gastos registrados
              </p>
            ) : (
              <div className="space-y-4">
                {stats.byMonth.map((item) => {
                  // Parsear el mes correctamente evitando problemas de zona horaria
                  const [year, month] = item.month.split('-')
                  const monthDate = new Date(parseInt(year), parseInt(month) - 1, 1)
                  
                  return (
                  <div key={item.month} className="space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="text-sm font-medium">
                        {monthDate.toLocaleDateString('es-CL', {
                          month: 'long',
                          year: 'numeric',
                        })}
                      </span>
                      <span className="text-sm font-bold">
                        {formatCurrency(item.total)}
                      </span>
                    </div>
                    <div className="flex items-center gap-2">
                      <div className="flex-1 h-2 bg-secondary rounded-full overflow-hidden">
                        <div
                          className="h-full bg-primary rounded-full"
                          style={{
                            width: stats.total > 0
                              ? `${(item.total / stats.total) * 100}%`
                              : '0%',
                          }}
                        />
                      </div>
                      <span className="text-xs text-muted-foreground w-12 text-right">
                        {item.count}
                      </span>
                    </div>
                  </div>
                  )
                })}
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  )
}


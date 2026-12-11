import { request } from './http'

export type DashboardStats = Record<string, any>

export type BusinessCategoryAmount = {
  category_id?: number
  category_name?: string
  in_amount?: number
  out_amount?: number
  inbound_amount?: number
  outbound_amount?: number
  net_amount?: number
}

export type BusinessOverview = {
  inbound_amount?: number
  outbound_amount?: number
  all_category_amount?: number
  sales_amount?: number
  other_expense_amount?: number
  gross_profit_amount?: number
  net_profit_amount?: number
  sales_order_count?: number
  inventory_in_count?: number
  inventory_out_count?: number
  categories?: BusinessCategoryAmount[]
}

export type HomeChartLinePoint = {
  date?: string
  amount?: number
  orders?: number
}

export type HomeChartPieItem = {
  channel?: string
  channel_name?: string
  amount?: number
  orders?: number
  percent?: number
}

export type HomeChartRadarItem = {
  name?: string
  value?: number
}

export type HomeCharts = {
  start_date?: string
  end_date?: string
  line?: HomeChartLinePoint[]
  pie?: HomeChartPieItem[]
  radar?: HomeChartRadarItem[]
  overview?: BusinessOverview
}

export function getDashboardStats(authToken: string, params: { period?: string; store_id?: number }) {
  return request<DashboardStats>('/statistics/dashboard', { method: 'GET', data: params, authToken })
}

export function getBusinessOverview(
  authToken: string,
  params: { start_date: string; end_date: string; store_id?: number }
) {
  return request<BusinessOverview>('/statistics/business-overview', { method: 'GET', data: params, authToken })
}

export function getHomeCharts(
  authToken: string,
  params: { start_date: string; end_date: string; granularity: 'day' | 'month'; store_id?: number }
) {
  return request<HomeCharts>('/statistics/home-charts', { method: 'GET', data: params, authToken })
}

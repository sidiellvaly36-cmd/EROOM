export type ResourceCategory =
  | 'html'
  | 'javascript'
  | 'css'
  | 'image'
  | 'font'
  | 'other'

export interface ResourceBreakdown {
  html: number
  javascript: number
  css: number
  image: number
  font: number
  other: number
}

export interface PageMeasurement {
  pageId: string
  measuredAt: string
  transferBytes: number
  encodedBytes: number
  decodedBytes: number
  requests: number
  breakdown: ResourceBreakdown
  reliable: boolean
  missingTransferSize: boolean
}

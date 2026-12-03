// 1 KB is 1,000 bytes, as in the 14 KB limit.
export function kilobytes(bytes: number): string {
  return `${(bytes / 1000).toFixed(1)} KB`
}

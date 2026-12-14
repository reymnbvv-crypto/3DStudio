/** 讓瀏覽器在本機處理下載，保留一小段時間供另開分頁的裝置讀取。 */
export function downloadBlob(file: Blob, name: string) {
  const a = document.createElement('a')
  const url = URL.createObjectURL(file)
  a.href = url
  a.download = name
  a.click()
  setTimeout(() => URL.revokeObjectURL(url), 30000)
}

import { getDocument, GlobalWorkerOptions } from 'pdfjs-dist/legacy/build/pdf.mjs'
import worker from 'pdfjs-dist/legacy/build/pdf.worker.min.mjs?url'
GlobalWorkerOptions.workerSrc = worker
export async function readPDF(file: File) {
  const doc = await getDocument({ data: await file.arrayBuffer() }).promise
  try {
    if (doc.numPages > 80) throw new Error('一次最多导入 80 页')
    const rows: string[] = []
    for (let n = 1; n <= doc.numPages; n++) {
      const layer = await (await doc.getPage(n)).getTextContent()
      rows.push(layer.items.map((item) => ('str' in item ? item.str : '')).join(' '))
    }
    return rows
  } finally {
    await doc.destroy()
  }
}
export async function renderPage(url: string, page: number, canvas: HTMLCanvasElement) {
  const doc = await getDocument({ url }).promise
  try {
    const sheet = await doc.getPage(page)
    const viewport = sheet.getViewport({ scale: 1.7 })
    canvas.width = viewport.width
    canvas.height = viewport.height
    await sheet.render({ canvas, viewport }).promise
  } finally {
    await doc.destroy()
  }
}

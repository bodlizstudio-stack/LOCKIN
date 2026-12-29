import { jsPDF } from 'jspdf'

async function loadFont(path: string): Promise<string> {
  const buffer = await fetch(path).then((r) => r.arrayBuffer())
  const bytes = new Uint8Array(buffer)
  let binary = ''
  for (let i = 0; i < bytes.length; i += 1) binary += String.fromCharCode(bytes[i])
  return btoa(binary)
}

export async function exportPdf(title: string, body: string) {
  const doc = new jsPDF({ unit: 'pt', format: 'a4' })
  const regular = await loadFont('/fonts/NotoSans-Regular.ttf')
  const bold = await loadFont('/fonts/NotoSans-Bold.ttf')
  doc.addFileToVFS('NotoSans-Regular.ttf', regular)
  doc.addFileToVFS('NotoSans-Bold.ttf', bold)
  doc.addFont('NotoSans-Regular.ttf', 'NotoSans', 'normal')
  doc.addFont('NotoSans-Bold.ttf', 'NotoSans', 'bold')
  doc.setFont('NotoSans', 'bold')
  doc.setFontSize(14)
  doc.text(title, 40, 48)
  doc.setFont('NotoSans', 'normal')
  doc.setFontSize(10)
  const lines = doc.splitTextToSize(body, 515)
  let y = 72
  for (const line of lines) {
    if (y > 800) {
      doc.addPage()
      y = 48
    }
    doc.text(line, 40, y)
    y += 14
  }
  doc.save('lock-in-porocilo.pdf')
}

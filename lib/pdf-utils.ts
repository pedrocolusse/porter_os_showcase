/**
 * Extracts text content from a PDF file using PDF.js
 */
export async function extractPdfText(file: File): Promise<string> {
  const arrayBuffer = await file.arrayBuffer()
  const pdf = await (window as any).pdfjsLib.getDocument({ data: arrayBuffer }).promise
  let text = ""

  for (let i = 1; i <= pdf.numPages; i++) {
    const page = await pdf.getPage(i)
    const textContent = await page.getTextContent()
    const pageText = textContent.items.map((item: any) => item.str).join(" ")
    text += pageText + "\n"
  }

  return text
}

/**
 * Downloads content as a PDF file with proper formatting
 */
export async function downloadPDF(content: string, filename: string): Promise<void> {
  try {
    // Dynamically import html2canvas-pro and jsPDF only on client-side
    const html2canvas = (await import("html2canvas-pro")).default
    const jsPDF = (await import("jspdf")).jsPDF

    // Create element with markdown-formatted content
    const element = document.createElement("div")
    element.style.backgroundColor = "#ffffff"
    element.style.padding = "40px"
    element.style.fontFamily = "'Segoe UI', Tahoma, Geneva, Verdana, sans-serif"
    element.style.lineHeight = "1.8"
    element.style.color = "#1f2937"
    element.style.fontSize = "11pt"
    element.style.width = "210mm"

    // Create title
    const title = document.createElement("h1")
    title.textContent = filename.replace(".pdf", "")
    title.style.fontSize = "28pt"
    title.style.fontWeight = "bold"
    title.style.marginBottom = "24pt"
    title.style.color = "#1f2937"
    title.style.borderBottom = "2px solid #e5e7eb"
    title.style.paddingBottom = "12pt"

    // Create content div and render markdown as formatted HTML
    const contentDiv = document.createElement("div")
    contentDiv.style.color = "#1f2937"

    // Parse markdown and convert to styled HTML
    const lines = content.split("\n")
    lines.forEach((line) => {
      if (!line.trim()) {
        const spacer = document.createElement("div")
        spacer.style.height = "8pt"
        contentDiv.appendChild(spacer)
        return
      }

      let element: HTMLElement

      // Heading 1
      if (line.match(/^# /)) {
        element = document.createElement("h2")
        element.textContent = line.replace(/^# /, "")
        element.style.fontSize = "18pt"
        element.style.fontWeight = "bold"
        element.style.marginTop = "16pt"
        element.style.marginBottom = "12pt"
        element.style.color = "#1f2937"
      }
      // Heading 2
      else if (line.match(/^## /)) {
        element = document.createElement("h3")
        element.textContent = line.replace(/^## /, "")
        element.style.fontSize = "14pt"
        element.style.fontWeight = "bold"
        element.style.marginTop = "12pt"
        element.style.marginBottom = "8pt"
        element.style.color = "#374151"
      }
      // Heading 3
      else if (line.match(/^### /)) {
        element = document.createElement("h4")
        element.textContent = line.replace(/^### /, "")
        element.style.fontSize = "12pt"
        element.style.fontWeight = "bold"
        element.style.marginTop = "10pt"
        element.style.marginBottom = "6pt"
        element.style.color = "#4b5563"
      }
      // Bold and italic
      else if (line.match(/^\*\*\*.*\*\*\*$/)) {
        element = document.createElement("p")
        element.textContent = line.replace(/\*\*\*/g, "")
        element.style.fontWeight = "bold"
        element.style.fontStyle = "italic"
        element.style.marginBottom = "8pt"
      }
      // Bold
      else if (line.match(/^\*\*.*\*\*$/)) {
        element = document.createElement("p")
        element.textContent = line.replace(/\*\*/g, "")
        element.style.fontWeight = "bold"
        element.style.marginBottom = "8pt"
      }
      // Italic
      else if (line.match(/^\*.*\*$/)) {
        element = document.createElement("p")
        element.textContent = line.replace(/\*/g, "")
        element.style.fontStyle = "italic"
        element.style.marginBottom = "8pt"
      }
      // Bullet list
      else if (line.match(/^- /)) {
        element = document.createElement("li")
        element.textContent = line.replace(/^- /, "")
        element.style.marginLeft = "20pt"
        element.style.marginBottom = "4pt"
      }
      // Numbered list
      else if (line.match(/^\d+\. /)) {
        element = document.createElement("li")
        element.textContent = line.replace(/^\d+\. /, "")
        element.style.marginLeft = "20pt"
        element.style.marginBottom = "4pt"
      }
      // Regular paragraph
      else {
        element = document.createElement("p")
        element.textContent = line
        element.style.marginBottom = "8pt"
        element.style.color = "#1f2937"
      }

      contentDiv.appendChild(element)
    })

    element.appendChild(title)
    element.appendChild(contentDiv)

    // Add to DOM off-screen
    element.style.position = "fixed"
    element.style.left = "-9999px"
    element.style.top = "-9999px"
    document.body.appendChild(element)

    // Render to canvas
    const canvas = await html2canvas(element, {
      scale: 2,
      logging: false,
      backgroundColor: "#ffffff",
      useCORS: true,
      allowTaint: true,
    })

    // Create PDF
    const pdf = new jsPDF({
      orientation: "portrait",
      unit: "mm",
      format: "a4",
    })

    const pageWidth = pdf.internal.pageSize.getWidth()
    const pageHeight = pdf.internal.pageSize.getHeight()
    const imgData = canvas.toDataURL("image/jpeg", 0.98)
    const imgHeight = (canvas.height * pageWidth) / canvas.width
    let heightLeft = imgHeight
    let position = 0

    pdf.addImage(imgData, "JPEG", 0, position, pageWidth, imgHeight)
    heightLeft -= pageHeight

    while (heightLeft >= 0) {
      position = heightLeft - imgHeight
      pdf.addPage()
      pdf.addImage(imgData, "JPEG", 0, position, pageWidth, imgHeight)
      heightLeft -= pageHeight
    }

    pdf.save(filename)

    // Cleanup
    document.body.removeChild(element)
  } catch (error) {
    console.error("Error generating PDF:", error)
    throw new Error("Erro ao gerar PDF. Tente novamente.")
  }
}

/**
 * Initializes PDF.js library by loading it from CDN
 * Should be called once in a useEffect on mount
 */
export function initializePdfJs(): () => void {
  const script = document.createElement("script")
  script.src = "https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.min.js"
  script.async = true
  script.onload = () => {
    // Set worker after PDF.js loads
    ;(window as any).pdfjsLib.GlobalWorkerOptions.workerSrc =
      "https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js"
  }
  document.head.appendChild(script)

  // Return cleanup function
  return () => {
    if (document.head.contains(script)) {
      document.head.removeChild(script)
    }
  }
}

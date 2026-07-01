import React from "react"
import {
  Document,
  Page,
  Text,
  View,
  StyleSheet,
  Font,
  pdf,
} from "@react-pdf/renderer"

// Register a standard font (Helvetica is built-in)
const styles = StyleSheet.create({
  page: {
    padding: 50,
    fontFamily: "Helvetica",
    fontSize: 10,
    lineHeight: 1.6,
    color: "#1f2937",
  },
  h1: {
    fontSize: 22,
    fontFamily: "Helvetica-Bold",
    marginTop: 16,
    marginBottom: 10,
    color: "#111827",
    borderBottomWidth: 2,
    borderBottomColor: "#e5e7eb",
    paddingBottom: 6,
  },
  h2: {
    fontSize: 16,
    fontFamily: "Helvetica-Bold",
    marginTop: 14,
    marginBottom: 8,
    color: "#1f2937",
    borderBottomWidth: 1,
    borderBottomColor: "#e5e7eb",
    paddingBottom: 4,
  },
  h3: {
    fontSize: 13,
    fontFamily: "Helvetica-Bold",
    marginTop: 10,
    marginBottom: 6,
    color: "#374151",
  },
  h4: {
    fontSize: 11,
    fontFamily: "Helvetica-Bold",
    marginTop: 8,
    marginBottom: 4,
    color: "#4b5563",
  },
  paragraph: {
    fontSize: 10,
    marginBottom: 6,
    textAlign: "justify" as const,
  },
  bold: {
    fontFamily: "Helvetica-Bold",
  },
  italic: {
    fontFamily: "Helvetica-Oblique",
  },
  boldItalic: {
    fontFamily: "Helvetica-BoldOblique",
  },
  listItem: {
    flexDirection: "row" as const,
    marginBottom: 3,
    paddingLeft: 12,
  },
  listBullet: {
    width: 14,
    fontSize: 10,
  },
  listContent: {
    flex: 1,
    fontSize: 10,
  },
  blockquote: {
    borderLeftWidth: 3,
    borderLeftColor: "#3b82f6",
    paddingLeft: 10,
    marginLeft: 4,
    marginBottom: 6,
    color: "#6b7280",
  },
  codeBlock: {
    backgroundColor: "#f3f4f6",
    padding: 8,
    marginBottom: 6,
    borderRadius: 4,
    fontFamily: "Courier",
    fontSize: 9,
  },
  codeInline: {
    fontFamily: "Courier",
    fontSize: 9,
    backgroundColor: "#f3f4f6",
  },
  hr: {
    borderBottomWidth: 1,
    borderBottomColor: "#d1d5db",
    marginTop: 10,
    marginBottom: 10,
  },
  // Table styles
  table: {
    marginBottom: 8,
    borderWidth: 1,
    borderColor: "#d1d5db",
  },
  tableRow: {
    flexDirection: "row" as const,
    borderBottomWidth: 1,
    borderBottomColor: "#d1d5db",
  },
  tableHeaderRow: {
    flexDirection: "row" as const,
    backgroundColor: "#eff6ff",
    borderBottomWidth: 2,
    borderBottomColor: "#93c5fd",
  },
  tableCell: {
    padding: 4,
    fontSize: 9,
    flex: 1,
    borderRightWidth: 1,
    borderRightColor: "#e5e7eb",
  },
  tableHeaderCell: {
    padding: 4,
    fontSize: 9,
    fontFamily: "Helvetica-Bold",
    flex: 1,
    borderRightWidth: 1,
    borderRightColor: "#93c5fd",
  },
  spacer: {
    height: 4,
  },
})

interface MarkdownNode {
  type: string
  content?: string
  children?: MarkdownNode[]
  items?: string[]
  rows?: string[][]
  header?: string[]
  level?: number
  ordered?: boolean
}

function parseMarkdown(markdown: string): MarkdownNode[] {
  const lines = markdown.split("\n")
  const nodes: MarkdownNode[] = []
  let i = 0

  while (i < lines.length) {
    const line = lines[i]

    // Empty line
    if (!line.trim()) {
      nodes.push({ type: "spacer" })
      i++
      continue
    }

    // Horizontal rule
    if (line.trim().match(/^(-{3,}|\*{3,}|_{3,})$/)) {
      nodes.push({ type: "hr" })
      i++
      continue
    }

    // Headings
    const headingMatch = line.match(/^(#{1,4})\s+(.+)/)
    if (headingMatch) {
      nodes.push({
        type: `h${headingMatch[1].length}`,
        content: headingMatch[2],
      })
      i++
      continue
    }

    // Code block
    if (line.trim().startsWith("```")) {
      const codeLines: string[] = []
      i++
      while (i < lines.length && !lines[i].trim().startsWith("```")) {
        codeLines.push(lines[i])
        i++
      }
      i++ // skip closing ```
      nodes.push({ type: "codeBlock", content: codeLines.join("\n") })
      continue
    }

    // Table (detect by pipe characters)
    if (line.includes("|") && line.trim().startsWith("|")) {
      const tableRows: string[][] = []
      let headerRow: string[] | null = null

      // Parse header row
      headerRow = line
        .split("|")
        .map((c) => c.trim())
        .filter((c) => c !== "")
      i++

      // Skip separator row (|---|---|)
      if (i < lines.length && lines[i].match(/^\|[\s\-:|]+\|/)) {
        i++
      }

      // Parse data rows
      while (i < lines.length && lines[i].includes("|") && lines[i].trim().startsWith("|")) {
        const row = lines[i]
          .split("|")
          .map((c) => c.trim())
          .filter((c) => c !== "")
        tableRows.push(row)
        i++
      }

      nodes.push({ type: "table", header: headerRow, rows: tableRows })
      continue
    }

    // Blockquote
    if (line.trim().startsWith(">")) {
      const quoteLines: string[] = []
      while (i < lines.length && lines[i].trim().startsWith(">")) {
        quoteLines.push(lines[i].replace(/^>\s?/, ""))
        i++
      }
      nodes.push({ type: "blockquote", content: quoteLines.join("\n") })
      continue
    }

    // Unordered list
    if (line.match(/^\s*[-*+]\s/)) {
      const items: string[] = []
      while (i < lines.length && lines[i].match(/^\s*[-*+]\s/)) {
        items.push(lines[i].replace(/^\s*[-*+]\s/, ""))
        i++
      }
      nodes.push({ type: "list", items, ordered: false })
      continue
    }

    // Ordered list
    if (line.match(/^\s*\d+\.\s/)) {
      const items: string[] = []
      while (i < lines.length && lines[i].match(/^\s*\d+\.\s/)) {
        items.push(lines[i].replace(/^\s*\d+\.\s/, ""))
        i++
      }
      nodes.push({ type: "list", items, ordered: true })
      continue
    }

    // Regular paragraph
    nodes.push({ type: "paragraph", content: line })
    i++
  }

  return nodes
}

function renderInlineText(text: string): React.ReactNode[] {
  const parts: React.ReactNode[] = []
  // Match bold+italic, bold, italic, inline code, and plain text
  const regex = /(\*\*\*(.+?)\*\*\*|\*\*(.+?)\*\*|\*(.+?)\*|`(.+?)`|([^*`]+))/g
  let match
  let key = 0

  while ((match = regex.exec(text)) !== null) {
    if (match[2]) {
      // bold+italic
      parts.push(
        <Text key={key++} style={styles.boldItalic}>
          {match[2]}
        </Text>
      )
    } else if (match[3]) {
      // bold
      parts.push(
        <Text key={key++} style={styles.bold}>
          {match[3]}
        </Text>
      )
    } else if (match[4]) {
      // italic
      parts.push(
        <Text key={key++} style={styles.italic}>
          {match[4]}
        </Text>
      )
    } else if (match[5]) {
      // inline code
      parts.push(
        <Text key={key++} style={styles.codeInline}>
          {match[5]}
        </Text>
      )
    } else if (match[6]) {
      // plain text
      parts.push(<Text key={key++}>{match[6]}</Text>)
    }
  }

  return parts.length > 0 ? parts : [<Text key={0}>{text}</Text>]
}

function MarkdownPDFContent({ markdown }: { markdown: string }) {
  const nodes = parseMarkdown(markdown)

  return (
    <>
      {nodes.map((node, idx) => {
        switch (node.type) {
          case "h1":
            return (
              <Text key={idx} style={styles.h1}>
                {node.content}
              </Text>
            )
          case "h2":
            return (
              <Text key={idx} style={styles.h2}>
                {node.content}
              </Text>
            )
          case "h3":
            return (
              <Text key={idx} style={styles.h3}>
                {node.content}
              </Text>
            )
          case "h4":
            return (
              <Text key={idx} style={styles.h4}>
                {node.content}
              </Text>
            )
          case "paragraph":
            return (
              <Text key={idx} style={styles.paragraph}>
                {renderInlineText(node.content || "")}
              </Text>
            )
          case "list":
            return (
              <View key={idx}>
                {(node.items || []).map((item, itemIdx) => (
                  <View key={itemIdx} style={styles.listItem}>
                    <Text style={styles.listBullet}>
                      {node.ordered ? `${itemIdx + 1}.` : "•"}
                    </Text>
                    <Text style={styles.listContent}>
                      {renderInlineText(item)}
                    </Text>
                  </View>
                ))}
              </View>
            )
          case "blockquote":
            return (
              <View key={idx} style={styles.blockquote}>
                <Text style={styles.paragraph}>
                  {renderInlineText(node.content || "")}
                </Text>
              </View>
            )
          case "codeBlock":
            return (
              <View key={idx} style={styles.codeBlock}>
                <Text>{node.content}</Text>
              </View>
            )
          case "table":
            return (
              <View key={idx} style={styles.table}>
                {node.header && (
                  <View style={styles.tableHeaderRow}>
                    {node.header.map((cell, cellIdx) => (
                      <Text key={cellIdx} style={styles.tableHeaderCell}>
                        {cell}
                      </Text>
                    ))}
                  </View>
                )}
                {(node.rows || []).map((row, rowIdx) => (
                  <View key={rowIdx} style={styles.tableRow}>
                    {row.map((cell, cellIdx) => (
                      <Text key={cellIdx} style={styles.tableCell}>
                        {cell}
                      </Text>
                    ))}
                  </View>
                ))}
              </View>
            )
          case "hr":
            return <View key={idx} style={styles.hr} />
          case "spacer":
            return <View key={idx} style={styles.spacer} />
          default:
            return null
        }
      })}
    </>
  )
}

function DossierPDFDocument({
  markdown,
  title,
}: {
  markdown: string
  title: string
}) {
  return (
    <Document>
      <Page size="A4" style={styles.page}>
        <Text style={styles.h1}>{title}</Text>
        <MarkdownPDFContent markdown={markdown} />
      </Page>
    </Document>
  )
}

export async function generateDossierPDF(
  markdown: string,
  title: string
): Promise<void> {
  const blob = await pdf(
    <DossierPDFDocument markdown={markdown} title={title} />
  ).toBlob()

  const url = URL.createObjectURL(blob)
  const link = document.createElement("a")
  link.href = url
  link.download = `${title.replace(/[^a-zA-Z0-9À-ú\s_-]/g, "").replace(/\s+/g, "_")}.pdf`
  document.body.appendChild(link)
  link.click()
  document.body.removeChild(link)
  URL.revokeObjectURL(url)
}

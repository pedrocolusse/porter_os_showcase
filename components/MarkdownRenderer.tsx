"use client"

import ReactMarkdown from "react-markdown"
import remarkGfm from "remark-gfm"
import { ReactNode } from "react"

interface MarkdownRendererProps {
  content: string
}

interface CodeProps {
  node?: any
  inline?: boolean
  children?: ReactNode
  className?: string
  [key: string]: any
}

export const MarkdownRenderer = ({ content }: MarkdownRendererProps) => {
  return (
    <div className="w-full prose prose-sm max-w-none text-foreground leading-relaxed overflow-visible">
      <ReactMarkdown
        remarkPlugins={[remarkGfm]}
        components={{
          h1: ({ node, ...props }) => (
            <h1 className="text-3xl font-bold text-foreground mt-8 mb-4 border-b-2 border-blue-500 pb-3 break-words" {...props} />
          ),
          h2: ({ node, ...props }) => (
            <h2 className="text-2xl font-bold text-foreground mt-6 mb-3 text-blue-700 break-words" {...props} />
          ),
          h3: ({ node, ...props }) => (
            <h3 className="text-xl font-semibold text-foreground mt-4 mb-2 text-blue-600 break-words" {...props} />
          ),
          h4: ({ node, ...props }) => (
            <h4 className="text-lg font-semibold text-foreground mt-3 mb-2 break-words" {...props} />
          ),
          p: ({ node, ...props }) => (
            <p className="text-foreground mb-4 leading-relaxed text-justify break-words" {...props} />
          ),
          ul: ({ node, ...props }) => (
            <ul className="list-disc list-inside mb-4 space-y-2 text-foreground ml-4" {...props} />
          ),
          ol: ({ node, ...props }) => (
            <ol className="list-decimal list-inside mb-4 space-y-2 text-foreground ml-4" {...props} />
          ),
          li: ({ node, ...props }) => (
            <li className="text-foreground ml-2 break-words" {...props} />
          ),
          blockquote: ({ node, ...props }) => (
            <blockquote 
              className="border-l-4 border-blue-400 bg-blue-50 p-4 my-4 rounded-lg text-foreground italic break-words" 
              {...props} 
            />
          ),
          code: ({ node, inline, ...props }: CodeProps) =>
            inline ? (
              <code className="bg-muted px-3 py-1 rounded text-sm font-mono text-foreground border border-border break-words" {...props} />
            ) : (
              <code className="block bg-muted-foreground text-primary-foreground p-4 rounded-lg font-mono text-sm my-4 overflow-x-auto w-full" {...props} />
            ),
          table: ({ node, ...props }) => (
            <div className="overflow-x-auto my-4 w-full">
              <table 
                className="w-full border-collapse border border-border bg-card shadow-sm rounded-lg overflow-hidden" 
                {...props} 
              />
            </div>
          ),
          thead: ({ node, ...props }) => (
            <thead className="bg-blue-100" {...props} />
          ),
          tbody: ({ node, ...props }) => (
            <tbody className="divide-y divide-border" {...props} />
          ),
          tr: ({ node, ...props }) => (
            <tr className="hover:bg-accent transition-colors" {...props} />
          ),
          th: ({ node, ...props }) => (
            <th className="border border-border bg-blue-600 text-white p-3 text-left font-semibold" {...props} />
          ),
          td: ({ node, ...props }) => (
            <td className="border border-border p-3 text-foreground break-words" {...props} />
          ),
          strong: ({ node, ...props }) => (
            <strong className="font-bold text-foreground" {...props} />
          ),
          em: ({ node, ...props }) => (
            <em className="italic text-foreground" {...props} />
          ),
          hr: ({ node, ...props }) => (
            <hr className="my-6 border-t-2 border-border" {...props} />
          ),
        }}
      >
        {content}
      </ReactMarkdown>
    </div>
  )
}

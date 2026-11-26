import { Children, memo, useEffect, useState } from "react";
import ReactMarkdown from "react-markdown";
import rehypeHighlight from "rehype-highlight";
import remarkGfm from "remark-gfm";
import { Check, Copy } from "lucide-react";

async function writeClipboard(text) {
  if (navigator.clipboard?.writeText) {
    await navigator.clipboard.writeText(text);
    return;
  }

  const field = document.createElement("textarea");
  field.value = text;
  field.setAttribute("readonly", "");
  field.style.position = "fixed";
  field.style.opacity = "0";
  document.body.appendChild(field);
  field.select();
  const copied = document.execCommand("copy");
  field.remove();
  if (!copied) throw new Error("Copy failed");
}

export function CopyButton({ text, label = "Copy code", className = "" }) {
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!copied) return undefined;
    const timeout = window.setTimeout(() => setCopied(false), 1800);
    return () => window.clearTimeout(timeout);
  }, [copied]);

  const copy = async () => {
    try {
      await writeClipboard(typeof text === "function" ? text() : text);
      setCopied(true);
    } catch {
      setCopied(false);
    }
  };

  return (
    <button type="button" onClick={copy} className={`chat-copy-button ${className}`} aria-label={copied ? "Copied" : label}>
      {copied ? <Check size={14} aria-hidden="true" /> : <Copy size={14} aria-hidden="true" />}
      <span aria-live="polite">{copied ? "Copied" : label}</span>
    </button>
  );
}

function getCodeText(children) {
  return Children.toArray(children).map((child) => {
    if (typeof child === "string") return child;
    return typeof child?.props?.children === "string" ? child.props.children : "";
  }).join("").replace(/\n$/, "");
}

function getLanguage(children) {
  const code = Children.toArray(children).find((child) => child?.props?.className);
  const match = code?.props?.className?.match(/language-([\w+-]+)/);
  if (!match) return "Code";
  const aliases = { js: "JavaScript", jsx: "React JSX", ts: "TypeScript", tsx: "React TSX", py: "Python", sh: "Shell", bash: "Shell", yml: "YAML", md: "Markdown", text: "Text" };
  const language = match[1];
  return aliases[language.toLowerCase()] || language.charAt(0).toUpperCase() + language.slice(1);
}

function CodeBlock({ children }) {
  const codeText = getCodeText(children);
  const language = getLanguage(children);

  return (
    <section className="chat-code-block" aria-label={`${language} code block`}>
      <div className="chat-code-toolbar" data-copy-exclude="true">
        <span>{language}</span>
        <CopyButton text={codeText} />
      </div>
      <pre>{children}</pre>
    </section>
  );
}

const markdownComponents = {
  pre: CodeBlock,
  code({ className, children, ...props }) {
    if (className) return <code className={className} {...props}>{children}</code>;
    return <code className="chat-inline-code" {...props}>{children}</code>;
  },
  a({ href = "", children, ...props }) {
    const external = /^https?:\/\//i.test(href);
    return <a href={href} target={external ? "_blank" : undefined} rel={external ? "noopener noreferrer" : undefined} {...props}>{children}</a>;
  },
  table({ children }) {
    return <div className="chat-table-scroll"><table>{children}</table></div>;
  },
};

const MarkdownRenderer = memo(function MarkdownRenderer({ content = "" }) {
  return (
    <div className="chat-markdown">
      <ReactMarkdown remarkPlugins={[remarkGfm]} rehypePlugins={[rehypeHighlight]} components={markdownComponents}>
        {content}
      </ReactMarkdown>
    </div>
  );
});

export default MarkdownRenderer;

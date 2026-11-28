import { Children, isValidElement, memo, useEffect, useState } from "react";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import { Check, Copy } from "lucide-react";
import { createLowlight } from "lowlight";
import javascript from "highlight.js/lib/languages/javascript";
import typescript from "highlight.js/lib/languages/typescript";
import python from "highlight.js/lib/languages/python";
import json from "highlight.js/lib/languages/json";
import sql from "highlight.js/lib/languages/sql";
import bash from "highlight.js/lib/languages/bash";
import css from "highlight.js/lib/languages/css";
import xml from "highlight.js/lib/languages/xml";
import markdown from "highlight.js/lib/languages/markdown";
import yaml from "highlight.js/lib/languages/yaml";
import java from "highlight.js/lib/languages/java";
import cpp from "highlight.js/lib/languages/cpp";

const highlightLanguages = { javascript, typescript, python, json, sql, bash, css, xml, markdown, yaml, java, cpp };
const markdownPlugins = [remarkGfm];
const lowlight = createLowlight(highlightLanguages);
lowlight.registerAlias({ javascript: ["js"], typescript: ["ts"], python: ["py"], bash: ["sh", "shell"], xml: ["html", "svg"], markdown: ["md"], yaml: ["yml"] });

function getHastText(node) {
  if (node.type === "text") return node.value;
  return node.children?.map(getHastText).join("") || "";
}

function rehypeSelectedHighlight() {
  return (tree) => {
    const visit = (node, parent) => {
      if (node.type === "element" && node.tagName === "code" && parent?.tagName === "pre") {
        const classes = Array.isArray(node.properties?.className) ? node.properties.className : [];
        const languageClass = classes.find((name) => /^(language|lang)-/.test(name));
        const language = languageClass?.replace(/^(language|lang)-/, "");
        if (language && lowlight.registered(language)) {
          node.children = lowlight.highlight(language, getHastText(node)).children;
          node.properties.className = [...new Set([...classes, "hljs"])];
        }
      }
      node.children?.forEach((child) => visit(child, node));
    };
    visit(tree, null);
  };
}

const markdownRehypePlugins = [rehypeSelectedHighlight];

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
  const getText = (child) => {
    if (typeof child === "string" || typeof child === "number") return String(child);
    if (Array.isArray(child)) return child.map(getText).join("");
    return isValidElement(child) ? getText(child.props.children) : "";
  };
  return getText(Children.toArray(children)).replace(/\n$/, "");
}

function getLanguage(children) {
  const code = Children.toArray(children).find((child) => child?.props?.className);
  const match = code?.props?.className?.match(/language-([\w+-]+)/);
  if (!match) return "Code";
  const aliases = { js: "JavaScript", javascript: "JavaScript", jsx: "React JSX", ts: "TypeScript", typescript: "TypeScript", tsx: "React TSX", py: "Python", python: "Python", sh: "Shell", bash: "Shell", yml: "YAML", yaml: "YAML", md: "Markdown", markdown: "Markdown", json: "JSON", sql: "SQL", html: "HTML", css: "CSS", text: "Text" };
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
  code({ className, children }) {
    if (className) return <code className={className}>{children}</code>;
    return <code className="chat-inline-code">{children}</code>;
  },
  a({ href = "", title, children }) {
    const external = /^https?:\/\//i.test(href);
    return <a href={href} title={title} target={external ? "_blank" : undefined} rel={external ? "noopener noreferrer" : undefined}>{children}</a>;
  },
  table({ children }) {
    return <div className="chat-table-scroll"><table>{children}</table></div>;
  },
};

const MarkdownRenderer = memo(function MarkdownRenderer({ content = "" }) {
  return (
    <div className="chat-markdown">
      <ReactMarkdown remarkPlugins={markdownPlugins} rehypePlugins={markdownRehypePlugins} components={markdownComponents}>
        {content}
      </ReactMarkdown>
    </div>
  );
});

export default MarkdownRenderer;

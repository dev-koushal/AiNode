import { memo, useRef } from "react";
import BrandLogo from "@/components/BrandLogo";
import MarkdownRenderer, { CopyButton } from "@/components/chat/MarkdownRenderer";

function getRenderedCopyText(root, fallback) {
  if (!root) return fallback;
  const content = root.cloneNode(true);
  content.querySelectorAll("[data-copy-exclude]").forEach((element) => element.remove());
  return content.innerText?.trimEnd() || fallback;
}

const ChatMessage = memo(function ChatMessage({ message }) {
  const isUser = message.role === "user";
  const contentRef = useRef(null);

  return (
    <div className={`flex w-full items-start gap-3 ${isUser ? "justify-end" : "justify-start"}`}>
      {!isUser && <BrandLogo className="mr-1 mt-1 h-auto w-[72px] shrink-0" alt="AInode assistant" />}
      <div className={`chat-message-content min-w-0 max-w-[92%] sm:max-w-[82%] ${isUser ? "chat-user-message rounded-2xl rounded-br-md border border-[#e5d9cd] bg-[#fffdfa] px-4 py-3 text-[#352d28] shadow-[0_5px_16px_rgba(83,57,40,0.04)]" : "chat-assistant-message flex-1 text-[#493d35]"}`}>
        {message.imageUrl && (
          <img src={message.imageUrl} alt="Attached image" className="mb-3 max-h-72 max-w-full rounded-xl border border-[#e8ded3] object-contain" />
        )}
        <div ref={contentRef}>
          <MarkdownRenderer content={message.content} />
        </div>
        {!isUser && message.content?.trim() && (
          <div className="mt-2 flex justify-end">
            <CopyButton text={() => getRenderedCopyText(contentRef.current, message.content)} label="Copy" />
          </div>
        )}
      </div>
    </div>
  );
});

export default ChatMessage;

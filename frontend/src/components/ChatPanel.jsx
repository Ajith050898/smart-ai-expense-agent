import { AlertCircle, Bot, Check, Mic, Send, Sparkles, Utensils } from "lucide-react";
import { currency, formatTime } from "../utils/formatters";

export default function ChatPanel({
  messages,
  isThinking,
  input,
  onInputChange,
  inputRef,
  chatHistoryRef,
  onSendMessage
}) {
  return (
    <section className="chat-card glass-card" id="chat">
      <div className="section-header chat-section-header"><div className="section-title"><div className="section-icon ai-icon"><Sparkles size={17} /></div><div><h3>Chat with Smart</h3><p>Your AI-powered finance companion</p></div></div><div className="assistant-status"><span className="online-dot" /> ONLINE</div></div>
      <div className="chat-subheader"><div className="assistant-identity"><div className="ai-avatar"><Bot size={17} /></div><span><strong>Smart AI</strong><small>Here to help with your money</small></span></div><span className="chat-day">TODAY</span></div>
      <div className="chat-history" ref={chatHistoryRef} aria-live="polite">
        {messages.map((message, index) => <div className={`message-row ${message.role}`} key={`${message.role}-${index}`}>
          {message.role === "assistant" && <div className="message-avatar"><Sparkles size={13} /></div>}
          <div className="message-column">
            {message.role === "assistant" && <div className="message-meta"><strong>Smart</strong><span>{formatTime(message.time || new Date())}</span></div>}
            <div className={`message-content ${message.role === "assistant" ? "assistant-bubble" : "user-bubble"}`}>{message.content}</div>
            {message.role === "assistant" && message.toolsUsed?.length > 0 && <div className={`tool-badge ${message.error ? "tool-error" : ""}`}><span className="tool-status-icon">{message.error ? <AlertCircle size={12} /> : <Check size={12} />}</span>{message.error ? "Action needs attention" : `Completed · ${message.toolsUsed.join(", ")}`}</div>}
            {message.expense && <div className="message-expense"><div className="expense-icon mini"><Utensils size={14} /></div><div><strong>{message.expense.description}</strong><small>{message.expense.category} · {new Date(message.expense.date).toLocaleDateString("en-IN", { day: "numeric", month: "short" })}</small></div><b>{currency.format(message.expense.amount)}</b></div>}
            {message.role === "user" && <div className="user-time">YOU · {formatTime(message.time || new Date())}</div>}
          </div>
        </div>)}
        {isThinking && <div className="message-row assistant"><div className="message-avatar"><Sparkles size={13} /></div><div className="message-column"><div className="message-meta"><strong>Smart</strong><span>thinking</span></div><div className="message-content assistant-bubble typing-bubble"><i /><i /><i /><span>Thinking through it</span></div></div></div>}
      </div>
      <div className="suggestion-row"><span>TRY ASKING</span><button onClick={() => onInputChange("Show my recent expenses")}>Recent spending</button><button onClick={() => onInputChange("Summarize my budget")}>Budget summary</button></div>
      <form className="chat-composer" onSubmit={onSendMessage}><input ref={inputRef} value={input} onChange={(event) => onInputChange(event.target.value)} placeholder="Ask anything about your expenses…" aria-label="Message the expense agent" disabled={isThinking} /><button type="button" className="composer-mic" aria-label="Microphone (voice input coming soon)" title="Voice input"><Mic size={17} /></button><button type="submit" className="send-button" disabled={isThinking || !input.trim()} aria-label="Send message"><Send size={16} /></button></form>
      <p className="chat-footnote"><Sparkles size={12} /> Smart can make mistakes. Check important details.</p>
    </section>
  );
}

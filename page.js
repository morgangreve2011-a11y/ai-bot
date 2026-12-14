"use client";

import { useEffect, useMemo, useRef, useState } from "react";

const STORAGE_KEY = "orbit-ai-workspace-v1";
const starterPrompts = [
  { icon: "✳", title: "Explain something", text: "Explain a difficult topic in simple terms, with an example." },
  { icon: "⌘", title: "Build a project", text: "Help me plan and build a modern website project step by step." },
  { icon: "↗", title: "Improve my writing", text: "Help me rewrite a piece of writing so it is clear and natural." },
  { icon: "▤", title: "Learn something new", text: "Create a practical beginner-friendly learning plan for a topic I choose." }
];

function makeChat() {
  return {
    id: crypto.randomUUID(),
    title: "New conversation",
    messages: [],
    updatedAt: Date.now()
  };
}

function Icon({ name, size = 18 }) {
  const common = { width: size, height: size, viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: 1.8, strokeLinecap: "round", strokeLinejoin: "round" };
  const paths = {
    plus: <><path d="M12 5v14M5 12h14" /></>,
    chat: <><path d="M20 11.5a7.5 7.5 0 0 1-7.5 7.5H5l1.8-3.2A7.5 7.5 0 1 1 20 11.5Z" /></>,
    folder: <><path d="M3 7.5A1.5 1.5 0 0 1 4.5 6H10l2 2h7.5A1.5 1.5 0 0 1 21 9.5v8a1.5 1.5 0 0 1-1.5 1.5h-15A1.5 1.5 0 0 1 3 17.5Z" /></>,
    settings: <><circle cx="12" cy="12" r="3" /><path d="m19.4 15 .1.1 1.1 1.8-1.8 1.8-1.8-1.1a7.8 7.8 0 0 1-1.7.7l-.5 2.1h-2.6l-.5-2.1a7.8 7.8 0 0 1-1.7-.7l-1.8 1.1-1.8-1.8 1.1-1.8a7.8 7.8 0 0 1-.7-1.7L5 12.8v-2.6l2.1-.5a7.8 7.8 0 0 1 .7-1.7L6.7 6.2l1.8-1.8 1.8 1.1a7.8 7.8 0 0 1 1.7-.7l.5-2.1h2.6l.5 2.1a7.8 7.8 0 0 1 1.7.7l1.8-1.1 1.8 1.8-1.1 1.8a7.8 7.8 0 0 1 .7 1.7l2.1.5v2.6l-2.1.5a7.8 7.8 0 0 1-.7 1.7Z" /></>,
    menu: <><path d="M4 6h16M4 12h16M4 18h16" /></>,
    send: <><path d="m22 2-7 20-4-9-9-4Z" /><path d="M22 2 11 13" /></>,
    close: <><path d="m18 6-12 12M6 6l12 12" /></>,
    trash: <><path d="M3 6h18M8 6V4h8v2m3 0-1 14H6L5 6m4 4v6m6-6v6" /></>,
    sun: <><circle cx="12" cy="12" r="4" /><path d="M12 2v2m0 16v2M4.93 4.93l1.42 1.42m11.3 11.3 1.42 1.42M2 12h2m16 0h2M4.93 19.07l1.42-1.42m11.3-11.3 1.42-1.42" /></>,
    moon: <><path d="M20.5 14.5A8.5 8.5 0 0 1 9.5 3.5 8.5 8.5 0 1 0 20.5 14.5Z" /></>,
    copy: <><rect x="8" y="8" width="12" height="12" rx="2" /><path d="M16 8V5a1 1 0 0 0-1-1H5a1 1 0 0 0-1 1v10a1 1 0 0 0 1 1h3" /></>,
    edit: <><path d="m15 5 4 4M4 20l4-.8L19 8a2.1 2.1 0 0 0-3-3L5 16l-1 4Z" /></>,
    spark: <><path d="m12 3 1.7 5.3L19 10l-5.3 1.7L12 17l-1.7-5.3L5 10l5.3-1.7L12 3Z" /><path d="m19 16 .8 2.2L22 19l-2.2.8L19 22l-.8-2.2L16 19l2.2-.8L19 16Z" /></>
  };
  return <svg {...common}>{paths[name] || paths.spark}</svg>;
}

function formatText(text) {
  // Lightweight formatting for headings, code, bold text and line breaks.
  const lines = String(text || "").split("\n");
  return lines.map((line, index) => {
    const pieces = line.split(/(`[^`]+`|\*\*[^*]+\*\*)/g);
    return (
      <span className="formatted-line" key={index}>
        {pieces.map((piece, i) => {
          if (piece.startsWith("**") && piece.endsWith("**")) return <strong key={i}>{piece.slice(2, -2)}</strong>;
          if (piece.startsWith("`") && piece.endsWith("`")) return <code key={i}>{piece.slice(1, -1)}</code>;
          return <span key={i}>{piece}</span>;
        })}
        {index < lines.length - 1 ? <br /> : null}
      </span>
    );
  });
}

export default function Home() {
  const [chats, setChats] = useState([]);
  const [activeId, setActiveId] = useState(null);
  const [projects, setProjects] = useState([]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [darkMode, setDarkMode] = useState(true);
  const [model, setModel] = useState("gemini-3.8-flash");
  const [temperature, setTemperature] = useState(0.7);
  const [toast, setToast] = useState("");
  const [projectName, setProjectName] = useState("");
  const [showProjectInput, setShowProjectInput] = useState(false);
  const bottomRef = useRef(null);
  const inputRef = useRef(null);
  const abortRef = useRef(null);

  const activeChat = chats.find((chat) => chat.id === activeId) || null;

  useEffect(() => {
    try {
      const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || "null");
      if (saved) {
        setChats(saved.chats || []);
        setProjects(saved.projects || []);
        setActiveId(saved.activeId || saved.chats?.[0]?.id || null);
        setDarkMode(saved.darkMode !== false);
        setModel(saved.model || "gemini-3.8-flash");
        setTemperature(typeof saved.temperature === "number" ? saved.temperature : 0.7);
      } else {
        const first = makeChat();
        setChats([first]);
        setActiveId(first.id);
      }
    } catch {
      const first = makeChat();
      setChats([first]);
      setActiveId(first.id);
    }
  }, []);

  useEffect(() => {
    if (chats.length || projects.length) {
      localStorage.setItem(STORAGE_KEY, JSON.stringify({ chats, projects, activeId, darkMode, model, temperature }));
    }
  }, [chats, projects, activeId, darkMode, model, temperature]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [activeChat?.messages, loading]);

  useEffect(() => {
    if (!toast) return;
    const timeout = setTimeout(() => setToast(""), 2400);
    return () => clearTimeout(timeout);
  }, [toast]);

  const sortedChats = useMemo(() => [...chats].sort((a, b) => b.updatedAt - a.updatedAt), [chats]);

  function newChat() {
    const chat = makeChat();
    setChats((current) => [chat, ...current]);
    setActiveId(chat.id);
    setInput("");
    setSidebarOpen(true);
    inputRef.current?.focus();
  }

  function updateActiveChat(updater) {
    setChats((current) => current.map((chat) => chat.id === activeId ? updater(chat) : chat));
  }

  async function sendMessage(textOverride) {
    const prompt = (textOverride ?? input).trim();
    if (!prompt || loading) return;
    if (!activeChat) {
      const chat = makeChat();
      setChats((current) => [chat, ...current]);
      setActiveId(chat.id);
      return;
    }

    const userMessage = { id: crypto.randomUUID(), role: "user", content: prompt };
    const assistantMessage = { id: crypto.randomUUID(), role: "assistant", content: "" };
    const nextMessages = [...activeChat.messages, userMessage, assistantMessage];
    const title = activeChat.messages.length === 0
      ? (prompt.length > 38 ? `${prompt.slice(0, 38)}…` : prompt)
      : activeChat.title;

    setChats((current) => current.map((chat) => chat.id === activeId
      ? { ...chat, title, messages: nextMessages, updatedAt: Date.now() }
      : chat));
    setInput("");
    setLoading(true);

    const controller = new AbortController();
    abortRef.current = controller;

    try {
      const response = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          model,
          temperature,
          messages: [...activeChat.messages, userMessage].map((message) => ({
            role: message.role === "assistant" ? "model" : "user",
            content: message.content
          }))
        }),
        signal: controller.signal
      });

      if (!response.ok) {
        const data = await response.json().catch(() => ({}));
        throw new Error(data.error || "The request could not be completed.");
      }
      if (!response.body) throw new Error("Your browser could not read the response stream.");

      const reader = response.body.getReader();
      const decoder = new TextDecoder();
      let fullText = "";

      while (true) {
        const { value, done } = await reader.read();
        if (done) break;
        fullText += decoder.decode(value, { stream: true });
        setChats((current) => current.map((chat) => chat.id === activeId
          ? {
              ...chat,
              messages: chat.messages.map((message) => message.id === assistantMessage.id
                ? { ...message, content: fullText }
                : message),
              updatedAt: Date.now()
            }
          : chat));
      }
      const finalText = fullText.trim() || "I couldn't generate a response. Please try again.";
      setChats((current) => current.map((chat) => chat.id === activeId
        ? {
            ...chat,
            messages: chat.messages.map((message) => message.id === assistantMessage.id
              ? { ...message, content: finalText }
              : message),
            updatedAt: Date.now()
          }
        : chat));
    } catch (error) {
      if (error.name !== "AbortError") {
        const message = error.message || "Something went wrong.";
        setChats((current) => current.map((chat) => chat.id === activeId
          ? {
              ...chat,
              messages: chat.messages.map((item) => item.id === assistantMessage.id
                ? { ...item, content: `**Something went wrong**\n${message}` }
                : item)
            }
          : chat));
      }
    } finally {
      setLoading(false);
      abortRef.current = null;
      inputRef.current?.focus();
    }
  }

  function stopGenerating() {
    abortRef.current?.abort();
    setLoading(false);
  }

  function deleteChat(id) {
    const remaining = chats.filter((chat) => chat.id !== id);
    setChats(remaining);
    if (activeId === id) setActiveId(remaining[0]?.id || null);
    setToast("Conversation deleted");
  }

  function addProject() {
    const name = projectName.trim();
    if (!name) return;
    setProjects((current) => [...current, { id: crypto.randomUUID(), name, createdAt: Date.now() }]);
    setProjectName("");
    setShowProjectInput(false);
  }

  async function copyMessage(content) {
    try {
      await navigator.clipboard.writeText(content);
      setToast("Copied to clipboard");
    } catch {
      setToast("Could not copy this message");
    }
  }

  return (
    <main className={darkMode ? "app-shell dark" : "app-shell light"}>
      <aside className={`sidebar ${sidebarOpen ? "sidebar-open" : "sidebar-closed"}`}>
        <div className="brand-row">
          <div className="brand-mark"><Icon name="spark" size={20} /></div>
          {sidebarOpen && <span className="brand-name">orbit<span>ai</span></span>}
          <button className="icon-button sidebar-toggle" onClick={() => setSidebarOpen(!sidebarOpen)} aria-label="Toggle sidebar">
            <Icon name="menu" />
          </button>
        </div>

        <button className="new-chat-button" onClick={newChat}>
          <Icon name="plus" size={17} />
          {sidebarOpen && <span>New chat</span>}
          {sidebarOpen && <kbd>⌘ K</kbd>}
        </button>

        {sidebarOpen && (
          <>
            <div className="side-section">
              <div className="section-label">WORKSPACE</div>
              <button className="side-link" onClick={() => setShowProjectInput(!showProjectInput)}>
                <Icon name="folder" size={17} /><span>Projects</span><span className="side-add">+</span>
              </button>
              {showProjectInput && (
                <form className="project-form" onSubmit={(event) => { event.preventDefault(); addProject(); }}>
                  <input value={projectName} onChange={(event) => setProjectName(event.target.value)} placeholder="Project name" autoFocus />
                  <button type="submit">Add</button>
                </form>
              )}
              {projects.map((project) => (
                <div className="project-item" key={project.id}>
                  <span className="project-dot" />{project.name}
                </div>
              ))}
            </div>

            <div className="side-section history-section">
              <div className="section-label">RECENT</div>
              {sortedChats.length === 0 && <p className="empty-history">Your conversations will appear here.</p>}
              {sortedChats.map((chat) => (
                <div className={`history-item ${chat.id === activeId ? "selected" : ""}`} key={chat.id}>
                  <button className="history-select" onClick={() => setActiveId(chat.id)}>
                    <Icon name="chat" size={15} /><span>{chat.title}</span>
                  </button>
                  <button className="history-delete" onClick={() => deleteChat(chat.id)} aria-label="Delete conversation">
                    <Icon name="trash" size={14} />
                  </button>
                </div>
              ))}
            </div>
          </>
        )}

        <div className="sidebar-bottom">
          <button className="side-link settings-link" onClick={() => setSettingsOpen(true)}>
            <Icon name="settings" size={17} />{sidebarOpen && <span>Settings</span>}
          </button>
          <div className="profile-row">
            <div className="avatar">O</div>
            {sidebarOpen && <div className="profile-copy"><strong>My workspace</strong><span>Personal</span></div>}
            {sidebarOpen && <span className="profile-menu">•••</span>}
          </div>
        </div>
      </aside>

      <section className="main-panel">
        <header className="topbar">
          <div className="topbar-left">
            {!sidebarOpen && <button className="icon-button" onClick={() => setSidebarOpen(true)} aria-label="Open sidebar"><Icon name="menu" /></button>}
            <span className="topbar-product">Orbit AI</span>
            <span className="topbar-divider">/</span>
            <span className="topbar-context">{activeChat?.title || "New conversation"}</span>
          </div>
          <div className="topbar-right">
            <div className="model-pill"><span className="status-dot" /> Gemini model</div>
            <button className="icon-button theme-toggle" onClick={() => setDarkMode(!darkMode)} aria-label="Toggle theme">
              <Icon name={darkMode ? "sun" : "moon"} size={17} />
            </button>
          </div>
        </header>

        <div className={`conversation-area ${activeChat?.messages?.length ? "has-messages" : ""}`}>
          {!activeChat?.messages?.length ? (
            <div className="welcome-wrap">
              <div className="welcome-symbol"><Icon name="spark" size={27} /></div>
              <div className="eyebrow">YOUR AI WORKSPACE</div>
              <h1>What can I help<br /><span>you figure out?</span></h1>
              <p className="welcome-description">Think, create, learn, and get things done.<br />Start with a question or choose a suggestion.</p>
              <div className="suggestion-grid">
                {starterPrompts.map((prompt) => (
                  <button className="suggestion-card" key={prompt.title} onClick={() => sendMessage(prompt.text)}>
                    <span className="suggestion-icon">{prompt.icon}</span>
                    <span className="suggestion-title">{prompt.title}</span>
                    <span className="suggestion-text">{prompt.text}</span>
                    <span className="suggestion-arrow">↗</span>
                  </button>
                ))}
              </div>
            </div>
          ) : (
            <div className="message-list">
              {activeChat.messages.map((message) => (
                <article className={`message-row ${message.role}`} key={message.id}>
                  {message.role === "assistant" ? (
                    <div className="assistant-avatar"><Icon name="spark" size={16} /></div>
                  ) : <div className="user-avatar">Y</div>}
                  <div className="message-content">
                    <div className="message-author">{message.role === "assistant" ? "Orbit" : "You"}</div>
                    <div className="message-text">{formatText(message.content || (loading ? "Thinking…" : ""))}</div>
                    {message.role === "assistant" && message.content && (
                      <div className="message-actions">
                        <button onClick={() => copyMessage(message.content)}><Icon name="copy" size={14} /> Copy</button>
                      </div>
                    )}
                  </div>
                </article>
              ))}
              <div ref={bottomRef} />
            </div>
          )}
        </div>

        <div className="composer-wrap">
          <form className="composer" onSubmit={(event) => { event.preventDefault(); sendMessage(); }}>
            <textarea
              ref={inputRef}
              value={input}
              onChange={(event) => setInput(event.target.value)}
              onKeyDown={(event) => {
                if (event.key === "Enter" && !event.shiftKey) {
                  event.preventDefault();
                  sendMessage();
                }
              }}
              placeholder="Message Orbit..."
              rows={1}
              aria-label="Message Orbit"
            />
            <div className="composer-footer">
              <div className="composer-tools">
                <button type="button" className="tool-button" onClick={() => setSettingsOpen(true)} title="Model settings">
                  <Icon name="settings" size={15} /><span>{model}</span>
                </button>
                <span className="composer-hint">AI can make mistakes. Check important information.</span>
              </div>
              {loading ? (
                <button type="button" className="send-button stop-button" onClick={stopGenerating} aria-label="Stop generating"><span className="stop-square" /></button>
              ) : (
                <button type="submit" className="send-button" disabled={!input.trim()} aria-label="Send message"><Icon name="send" size={17} /></button>
              )}
            </div>
          </form>
          <div className="footer-note">Powered by Google Gemini · Your chats are saved in this browser</div>
        </div>
      </section>

      {settingsOpen && (
        <div className="modal-backdrop" onMouseDown={(event) => { if (event.target === event.currentTarget) setSettingsOpen(false); }}>
          <section className="settings-modal">
            <div className="modal-heading">
              <div><div className="modal-kicker">PREFERENCES</div><h2>Settings</h2></div>
              <button className="icon-button" onClick={() => setSettingsOpen(false)} aria-label="Close settings"><Icon name="close" /></button>
            </div>
            <div className="setting-block">
              <label htmlFor="model-select">Gemini model</label>
              <p>Choose the model your server will request. Availability depends on your API key.</p>
              <input id="model-select" value={model} onChange={(event) => setModel(event.target.value.trim())} placeholder="gemini-3.8-flash" />
              <span className="setting-help">Default: gemini-3.8-flash. You can change this to a model available to your Google AI Studio account.</span>
            </div>
            <div className="setting-block">
              <div className="setting-label-row"><label htmlFor="temperature">Creativity</label><strong>{temperature.toFixed(1)}</strong></div>
              <p>Lower values are more consistent. Higher values allow more variety.</p>
              <input id="temperature" className="range-input" type="range" min="0" max="1.5" step="0.1" value={temperature} onChange={(event) => setTemperature(Number(event.target.value))} />
            </div>
            <div className="setting-block">
              <label>Appearance</label>
              <div className="appearance-options">
                <button className={!darkMode ? "appearance-option active" : "appearance-option"} onClick={() => setDarkMode(false)}><Icon name="sun" /> Light</button>
                <button className={darkMode ? "appearance-option active" : "appearance-option"} onClick={() => setDarkMode(true)}><Icon name="moon" /> Dark</button>
              </div>
            </div>
            <div className="modal-actions"><button className="primary-button" onClick={() => setSettingsOpen(false)}>Save preferences</button></div>
          </section>
        </div>
      )}

      {toast && <div className="toast">{toast}</div>}
    </main>
  );
}

import { useEffect, useMemo, useRef, useState } from "react";
import AllExpensesDialog from "./components/AllExpensesDialog";
import CategoryBreakdownCard from "./components/CategoryBreakdownCard";
import ChatPanel from "./components/ChatPanel";
import HelpDialog from "./components/HelpDialog";
import OverviewSection from "./components/OverviewSection";
import RecentExpensesCard from "./components/RecentExpensesCard";
import Sidebar from "./components/Sidebar";
import TopHeader from "./components/TopHeader";
import { API_URL, categories, navItems } from "./data/dashboardConfig";

const EMPTY_SUMMARY = { totalSpent: 0, expenseCount: 0, breakdown: {} };
const INITIAL_MESSAGE = {
  role: "assistant",
  content: "Hi, I’m Smart. I can add expenses, show your spending, summarize your budget, or delete an expense. What would you like to do?",
  toolsUsed: [],
  time: new Date()
};

function App() {
  const [messages, setMessages] = useState([INITIAL_MESSAGE]);
  const [expenses, setExpenses] = useState([]);
  const [summary, setSummary] = useState(EMPTY_SUMMARY);
  const [input, setInput] = useState("");
  const [isThinking, setIsThinking] = useState(false);
  const [dashboardError, setDashboardError] = useState("");
  const [dashboardLoading, setDashboardLoading] = useState(true);
  const [activeNav, setActiveNav] = useState("Chat Agent");
  const [mobileOpen, setMobileOpen] = useState(false);
  const [collapsed, setCollapsed] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const [notificationsOpen, setNotificationsOpen] = useState(false);
  const [helpOpen, setHelpOpen] = useState(false);
  const [allExpensesOpen, setAllExpensesOpen] = useState(false);
  const chatHistoryRef = useRef(null);
  const inputRef = useRef(null);

  const total = Number(summary.totalSpent || 0);
  const categoryRows = useMemo(
    () => categories.map((category) => ({
      category,
      amount: Number(summary.breakdown?.[category] || 0)
    })),
    [summary]
  );
  const donutGradient = useMemo(() => {
    const colors = { Food: "#fb923c", Travel: "#22d3ee", Shopping: "#a78bfa", Bills: "#fbbf24", Other: "#60a5fa" };
    let cursor = 0;
    const segments = categoryRows.map(({ category, amount }) => {
      const share = total ? (amount / total) * 100 : 0;
      const segment = `${colors[category]} ${cursor}% ${cursor + share}%`;
      cursor += share;
      return segment;
    });
    return total ? `conic-gradient(${segments.join(", ")})` : "conic-gradient(#29324b 0% 100%)";
  }, [categoryRows, total]);

  async function refreshDashboard() {
    setDashboardLoading(true);
    try {
      const response = await fetch(`${API_URL}/expenses`);
      const data = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(data.error || "Could not load expenses.");
      const nextExpenses = data.expenses || [];
      setExpenses(nextExpenses);
      setSummary(data.summary || EMPTY_SUMMARY);
      setDashboardError("");
      return nextExpenses;
    } catch (error) {
      setDashboardError(error.message || "Could not reach the expense service. Check your connection and try again.");
      return [];
    } finally {
      setDashboardLoading(false);
    }
  }

  useEffect(() => { refreshDashboard(); }, []);

  useEffect(() => {
    const chatHistory = chatHistoryRef.current;
    if (chatHistory) chatHistory.scrollTo({ top: chatHistory.scrollHeight, behavior: "smooth" });
  }, [messages, isThinking]);

  useEffect(() => {
    if (!helpOpen && !allExpensesOpen) return undefined;
    function closeOnEscape(event) {
      if (event.key === "Escape") {
        setHelpOpen(false);
        setAllExpensesOpen(false);
      }
    }
    window.addEventListener("keydown", closeOnEscape);
    return () => window.removeEventListener("keydown", closeOnEscape);
  }, [helpOpen, allExpensesOpen]);

  async function sendMessage(event) {
    event.preventDefault();
    const content = input.trim();
    if (!content || isThinking) return;

    const userMessage = { role: "user", content, time: new Date() };
    const conversation = [...messages, userMessage].map(({ role, content: messageContent }) => ({ role, content: messageContent }));
    setMessages((current) => [...current, userMessage]);
    setInput("");
    setIsThinking(true);

    try {
      const response = await fetch(`${API_URL}/chat`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ messages: conversation })
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(data.reply || "The agent returned an error.");
      const refreshedExpenses = await refreshDashboard();
      setMessages((current) => [...current, {
        role: "assistant",
        content: data.reply,
        toolsUsed: data.toolsUsed || [],
        time: new Date(),
        expense: (data.toolsUsed || []).includes("addExpense") ? refreshedExpenses[0] : null
      }]);
    } catch (error) {
      setMessages((current) => [...current, {
        role: "assistant",
        content: error.message || "Could not reach the expense agent.",
        toolsUsed: [],
        error: true,
        time: new Date()
      }]);
    } finally {
      setIsThinking(false);
    }
  }

  function goTo(item) {
    if (item.target === "settings") {
      setActiveNav("Settings");
      setMobileOpen(false);
      setProfileOpen(true);
      return;
    }
    setActiveNav(item.label);
    setMobileOpen(false);
    document.getElementById(item.target)?.scrollIntoView({ behavior: "smooth", block: "start" });
  }

  function startAddExpense() {
    setHelpOpen(false);
    setActiveNav("Chat Agent");
    document.getElementById("chat")?.scrollIntoView({ behavior: "smooth", block: "start" });
    window.setTimeout(() => inputRef.current?.focus(), 350);
  }

  return (
    <div className={`app-layout ${collapsed ? "sidebar-collapsed" : ""}`}>
      <Sidebar
        collapsed={collapsed}
        onToggleCollapsed={() => setCollapsed((current) => !current)}
        mobileOpen={mobileOpen}
        onCloseMobile={() => setMobileOpen(false)}
        activeNav={activeNav}
        onNavigate={goTo}
        onToggleProfile={() => setProfileOpen((current) => !current)}
      />

      <main className="main-content">
        <TopHeader
          profileOpen={profileOpen}
          onToggleProfile={() => setProfileOpen((current) => !current)}
          onCloseProfile={() => setProfileOpen(false)}
          notificationsOpen={notificationsOpen}
          onToggleNotifications={() => setNotificationsOpen((current) => !current)}
          onOpenHelp={() => setHelpOpen(true)}
          onOpenMobileMenu={() => setMobileOpen(true)}
        />

        <div className="page-content" id="dashboard">
          <OverviewSection
            summary={summary}
            total={total}
            onAddExpense={startAddExpense}
            onAskSmart={() => goTo(navItems[0])}
          />

          <div className="content-grid">
            <ChatPanel
              messages={messages}
              isThinking={isThinking}
              input={input}
              onInputChange={setInput}
              inputRef={inputRef}
              chatHistoryRef={chatHistoryRef}
              onSendMessage={sendMessage}
            />
            <div className="right-column">
              <CategoryBreakdownCard categoryRows={categoryRows} total={total} donutGradient={donutGradient} />
              <RecentExpensesCard
                error={dashboardError}
                isLoading={dashboardLoading}
                expenses={expenses}
                total={total}
                onRefresh={refreshDashboard}
                onAddExpense={startAddExpense}
                onViewAll={() => setAllExpensesOpen(true)}
              />
            </div>
          </div>

          <footer className="page-footer"><span>© 2026 Smartflow Finance</span><span><i className="online-dot" /> All your numbers are up to date</span></footer>
          <div id="settings" className="settings-anchor" />
        </div>
      </main>

      {helpOpen && <HelpDialog onClose={() => setHelpOpen(false)} onStart={startAddExpense} />}
      {allExpensesOpen && <AllExpensesDialog expenses={expenses} error={dashboardError} total={total} onClose={() => setAllExpensesOpen(false)} />}
    </div>
  );
}

export default App;

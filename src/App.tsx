import { useEffect, useMemo, useState, type FormEvent } from 'react'
import {
  FiArrowLeft,
  FiBarChart2,
  FiCalendar,
  FiCheck,
  FiChevronLeft,
  FiChevronRight,
  FiCreditCard,
  FiDollarSign,
  FiLogOut,
  FiPlus,
  FiTrash2,
  FiUser,
  FiX,
} from 'react-icons/fi'

type User = {
  email: string
  password: string
}

type Entry = {
  id: string
  type: 'expense' | 'income'
  date: string
  description: string
  category: string
  amount: number
}

type AccountData = {
  balance: number
  entries: Entry[]
}

const expenseCategories = [
  'Продукти',
  'Алкоголь',
  'Розваги',
  'Здоров’я',
  'Транспорт',
  'Все для дому',
  'Техніка',
  'Комунальні послуги',
  'Спорт і хобі',
  'Навчання',
  'Інше',
]
const incomeCategories = ['Зарплата', 'Додатковий дохід', 'Подарунок', 'Інше']
const months = [
  'Січень',
  'Лютий',
  'Березень',
  'Квітень',
  'Травень',
  'Червень',
  'Липень',
  'Серпень',
  'Вересень',
  'Жовтень',
  'Листопад',
  'Грудень',
]
const usersKey = 'investiq-users'
const sessionKey = 'investiq-session'

function readUsers(): User[] {
  const value = localStorage.getItem(usersKey)
  return value ? (JSON.parse(value) as User[]) : []
}

function readAccount(email: string): AccountData {
  const value = localStorage.getItem(`investiq-account-${email}`)
  return value ? (JSON.parse(value) as AccountData) : { balance: 0, entries: [] }
}

function formatMoney(value: number) {
  return new Intl.NumberFormat('uk-UA', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(value)
}

function formatDate(value: string) {
  const [year, month, day] = value.split('-')
  return `${day}.${month}.${year}`
}

function today() {
  const date = new Date()
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`
}

function App() {
  const [email, setEmail] = useState(() => localStorage.getItem(sessionKey) ?? '')
  const [authEmail, setAuthEmail] = useState('')
  const [mode, setMode] = useState<'login' | 'register'>('login')
  const [toast, setToast] = useState('')
  const [authError, setAuthError] = useState('')
  const [name, setName] = useState('')
  const [password, setPassword] = useState('')
  const [view, setView] = useState<'dashboard' | 'report'>('dashboard')
  const [tab, setTab] = useState<'expense' | 'income'>('expense')
  const [account, setAccount] = useState<AccountData>(() =>
    email ? readAccount(email) : { balance: 0, entries: [] },
  )
  const [date, setDate] = useState(today)
  const [description, setDescription] = useState('')
  const [category, setCategory] = useState('')
  const [amount, setAmount] = useState('')
  const [formError, setFormError] = useState('')
  const [balanceEditor, setBalanceEditor] = useState(false)
  const [balanceInput, setBalanceInput] = useState('')
  const [reportMonth, setReportMonth] = useState(new Date().getMonth())
  const [reportYear, setReportYear] = useState(new Date().getFullYear())
  const currentBalance = useMemo(
    () =>
      account.balance +
      account.entries.reduce(
        (total, entry) => total + (entry.type === 'income' ? entry.amount : -entry.amount),
        0,
      ),
    [account],
  )

  useEffect(() => {
    if (email) localStorage.setItem(`investiq-account-${email}`, JSON.stringify(account))
  }, [account, email])

  useEffect(() => {
    if (!toast) return
    const timer = window.setTimeout(() => setToast(''), 3200)
    return () => window.clearTimeout(timer)
  }, [toast])

  const filteredEntries = useMemo(
    () => account.entries.filter((entry) => entry.type === tab),
    [account.entries, tab],
  )
  const monthlyEntries = useMemo(
    () =>
      account.entries.filter((entry) => {
        const entryDate = new Date(`${entry.date}T00:00:00`)
        return entryDate.getMonth() === reportMonth && entryDate.getFullYear() === reportYear
      }),
    [account.entries, reportMonth, reportYear],
  )
  const monthExpenses = monthlyEntries
    .filter((entry) => entry.type === 'expense')
    .reduce((sum, entry) => sum + entry.amount, 0)
  const monthIncome = monthlyEntries
    .filter((entry) => entry.type === 'income')
    .reduce((sum, entry) => sum + entry.amount, 0)
  const expenseSummary = useMemo(
    () => summarize(monthlyEntries.filter((entry) => entry.type === 'expense')),
    [monthlyEntries],
  )
  const incomeSummary = useMemo(
    () => summarize(monthlyEntries.filter((entry) => entry.type === 'income')),
    [monthlyEntries],
  )

  function handleAuth(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setAuthError('')
    const normalizedEmail = authEmail.trim().toLowerCase()
    const users = readUsers()

    if (!normalizedEmail || !password || (mode === 'register' && !name.trim())) {
      setAuthError('Заповніть усі поля')
      return
    }

    if (mode === 'register') {
      if (users.some((user) => user.email === normalizedEmail)) {
        setAuthError('Користувач із такою електронною поштою вже існує')
        return
      }
      const nextUsers = [...users, { email: normalizedEmail, password }]
      localStorage.setItem(usersKey, JSON.stringify(nextUsers))
      localStorage.setItem(sessionKey, normalizedEmail)
      setEmail(normalizedEmail)
      setAccount(readAccount(normalizedEmail))
      setToast('Реєстрацію успішно завершено')
      return
    }

    const user = users.find(
      (item) => item.email === normalizedEmail && item.password === password,
    )
    if (!user) {
      setAuthError('Перевірте електронну пошту та пароль')
      return
    }
    localStorage.setItem(sessionKey, normalizedEmail)
    setEmail(normalizedEmail)
    setAccount(readAccount(normalizedEmail))
  }

  function logout() {
    localStorage.removeItem(sessionKey)
    setEmail('')
    setAuthEmail('')
    setPassword('')
    setName('')
    setView('dashboard')
    setTab('expense')
    setMode('login')
    setToast('Ви вийшли з облікового запису')
  }

  function addEntry(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setFormError('')
    const parsedAmount = Number(amount.replace(',', '.'))

    if (!description.trim() || !category || !Number.isFinite(parsedAmount) || parsedAmount <= 0) {
      setFormError('Заповніть опис, категорію та введіть суму більше нуля')
      return
    }

    const entry: Entry = {
      id: crypto.randomUUID(),
      type: tab,
      date,
      description: description.trim(),
      category,
      amount: parsedAmount,
    }
    setAccount((current) => ({ ...current, entries: [entry, ...current.entries] }))
    setDescription('')
    setCategory('')
    setAmount('')
  }

  function deleteEntry(id: string) {
    setAccount((current) => ({
      ...current,
      entries: current.entries.filter((entry) => entry.id !== id),
    }))
  }

  function saveBalance(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const parsed = Number(balanceInput.replace(',', '.'))
    if (!Number.isFinite(parsed) || parsed < 0) return
    const transactionTotal = account.entries.reduce(
      (total, entry) => total + (entry.type === 'income' ? entry.amount : -entry.amount),
      0,
    )
    setAccount((current) => ({ ...current, balance: parsed - transactionTotal }))
    setBalanceEditor(false)
    setBalanceInput('')
    setToast('Баланс оновлено')
  }

  function changeMonth(direction: number) {
    const nextDate = new Date(reportYear, reportMonth + direction, 1)
    setReportMonth(nextDate.getMonth())
    setReportYear(nextDate.getFullYear())
  }

  if (!email) {
    return (
      <main className="auth-page">
        <header className="site-header">
          <Brand />
        </header>
        <div className="auth-pattern" aria-hidden="true">
          <FinanceMark kind="bars" className="mark-one" />
          <FinanceMark kind="wallet" className="mark-two" />
          <FinanceMark kind="calculator" className="mark-three" />
          <FinanceMark kind="bars" className="mark-four" />
          <FinanceMark kind="wallet" className="mark-five" />
          <FinanceMark kind="calculator" className="mark-six" />
        </div>
        <section className="auth-hero">
          <div className="hero-copy">
            <h1>InvestIQ</h1>
            <p>SMART FINANCE</p>
          </div>
          <div className="auth-card">
            <div className="auth-intro">
              <span>{mode === 'login' ? 'Раді вас бачити знову' : 'Створіть свій акаунт'}</span>
              <p>
                {mode === 'login'
                  ? 'Увійдіть, щоб продовжити вести облік фінансів'
                  : 'Зареєструйтеся, щоб почати керувати фінансами'}
              </p>
            </div>
            <button className="google-button" type="button" onClick={() => setAuthError('Вхід через Google наразі недоступний')}>
              <span className="google-mark">G</span> Google
            </button>
            <div className="auth-divider"><span>або</span></div>
            <form className="auth-form" onSubmit={handleAuth}>
              {mode === 'register' && (
                <label>
                  Ім’я
                  <input
                    autoComplete="name"
                    value={name}
                    onChange={(event) => setName(event.target.value)}
                    placeholder="Ваше ім’я"
                  />
                </label>
              )}
              <label>
                Електронна пошта
                <input
                  type="email"
                  autoComplete="email"
                  value={authEmail}
                  onChange={(event) => setAuthEmail(event.target.value)}
                  placeholder="your@email.com"
                />
              </label>
              <label>
                Пароль
                <input
                  type="password"
                  autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
                  value={password}
                  onChange={(event) => setPassword(event.target.value)}
                  placeholder="Мінімум 6 символів"
                  minLength={6}
                />
              </label>
              {authError && <p className="form-error" role="alert">{authError}</p>}
              <div className="auth-actions">
                <button className="button button-primary" type="submit">
                  {mode === 'login' ? 'Увійти' : 'Зареєструватися'}
                </button>
                <button
                  className="button button-light"
                  type="button"
                  onClick={() => {
                    setMode(mode === 'login' ? 'register' : 'login')
                    setAuthError('')
                  }}
                >
                  {mode === 'login' ? 'Реєстрація' : 'Увійти'}
                </button>
              </div>
            </form>
          </div>
        </section>
        <div className="auth-bottom-marks" aria-hidden="true">
          <FinanceMark kind="calculator" />
          <FinanceMark kind="bars" />
        </div>
        {toast && <Toast message={toast} />}
      </main>
    )
  }

  return (
    <div className="app-shell">
      <header className="site-header dashboard-header">
        <Brand />
        <div className="user-menu">
          <span className="user-avatar"><FiUser /></span>
          <span className="user-name">{email.split('@')[0]}</span>
          <span className="header-divider" />
          <button className="logout-button" type="button" onClick={logout}>
            Вийти <FiLogOut />
          </button>
        </div>
      </header>
      <main className={`workspace ${view === 'report' ? 'report-workspace' : ''}`}>
        <div className="workspace-decoration" aria-hidden="true">
          <FinanceMark kind="wallet" />
          <FinanceMark kind="bars" />
          <FinanceMark kind="calculator" />
        </div>
        {view === 'dashboard' ? (
          <>
            <div className="dashboard-topline">
              <div className="balance-controls">
                <span className="muted-label">Баланс:</span>
                <strong className="balance-value">{formatMoney(currentBalance)} UAH</strong>
                <button className="button button-outline" type="button" onClick={() => {
                  setBalanceInput(String(currentBalance))
                  setBalanceEditor(true)
                }}>
                  Підтвердити
                </button>
              </div>
              <button className="report-link" type="button" onClick={() => setView('report')}>
                Перейти до розрахунків <FiBarChart2 />
              </button>
            </div>
            <section className="ledger-card">
              <div className="tabs" role="tablist" aria-label="Тип операцій">
                <button
                  className={`tab ${tab === 'expense' ? 'active' : ''}`}
                  type="button"
                  role="tab"
                  aria-selected={tab === 'expense'}
                  onClick={() => { setTab('expense'); setCategory(''); setFormError('') }}
                >
                  Витрати
                </button>
                <button
                  className={`tab ${tab === 'income' ? 'active' : ''}`}
                  type="button"
                  role="tab"
                  aria-selected={tab === 'income'}
                  onClick={() => { setTab('income'); setCategory(''); setFormError('') }}
                >
                  Доходи
                </button>
              </div>
              <form className="entry-form" onSubmit={addEntry}>
                <label className="date-field">
                  <FiCalendar />
                  <input aria-label="Дата" type="date" value={date} onChange={(event) => setDate(event.target.value)} />
                </label>
                <div className="entry-inputs">
                  <input
                    aria-label="Опис"
                    value={description}
                    onChange={(event) => setDescription(event.target.value)}
                    placeholder={tab === 'expense' ? 'Опис витрати' : 'Опис прибутку'}
                    maxLength={80}
                  />
                  <select aria-label="Категорія" value={category} onChange={(event) => setCategory(event.target.value)}>
                    <option value="">Категорія {tab === 'expense' ? 'витрати' : 'доходу'}</option>
                    {(tab === 'expense' ? expenseCategories : incomeCategories).map((item) => (
                      <option key={item} value={item}>{item}</option>
                    ))}
                  </select>
                  <input
                    className="amount-input"
                    aria-label="Сума"
                    type="number"
                    min="0.01"
                    step="0.01"
                    value={amount}
                    onChange={(event) => setAmount(event.target.value)}
                    placeholder="0,00"
                  />
                </div>
                <div className="entry-actions">
                  <button className="button button-primary" type="submit"><FiPlus /> Ввести</button>
                  <button className="button button-light" type="button" onClick={() => {
                    setDescription('')
                    setCategory('')
                    setAmount('')
                    setFormError('')
                  }}>
                    Очистити
                  </button>
                </div>
              </form>
              {formError && <p className="form-error entry-error" role="alert">{formError}</p>}
              <div className="ledger-content">
                <div className="table-wrap">
                  <table className="entries-table">
                    <thead>
                      <tr><th>Дата</th><th>Опис</th><th>Категорія</th><th>Сума</th><th aria-label="Дії" /></tr>
                    </thead>
                    <tbody>
                      {filteredEntries.map((entry) => (
                        <tr key={entry.id}>
                          <td data-label="Дата">{formatDate(entry.date)}</td>
                          <td data-label="Опис" className="description-cell">{entry.description}</td>
                          <td data-label="Категорія">{entry.category}</td>
                          <td data-label="Сума" className={entry.type === 'expense' ? 'expense-amount' : 'income-amount'}>
                            {entry.type === 'expense' ? '− ' : '+ '}{formatMoney(entry.amount)} грн.
                          </td>
                          <td className="delete-cell">
                            <button className="delete-button" type="button" aria-label={`Видалити: ${entry.description}`} onClick={() => deleteEntry(entry.id)}>
                              <FiTrash2 />
                            </button>
                          </td>
                        </tr>
                      ))}
                      {filteredEntries.length === 0 && (
                        <tr className="empty-row"><td colSpan={5}>Тут з’являться ваші {tab === 'expense' ? 'витрати' : 'доходи'}</td></tr>
                      )}
                      {Array.from({ length: Math.max(0, 5 - filteredEntries.length) }).map((_, index) => (
                        <tr className="blank-row" key={`blank-${index}`}><td colSpan={5} /></tr>
                      ))}
                    </tbody>
                  </table>
                </div>
                <aside className="summary-panel">
                  <h2>Зведення</h2>
                  {monthlySummary(account.entries, tab).length > 0 ? (
                    <ul>
                      {monthlySummary(account.entries, tab).map((item) => (
                        <li key={item.month}><span>{item.month}</span><span>{formatMoney(item.total)}</span></li>
                      ))}
                    </ul>
                  ) : (
                    <p className="summary-empty">Додайте першу операцію</p>
                  )}
                </aside>
              </div>
            </section>
          </>
        ) : (
          <section className="report-content">
            <div className="report-toolbar">
              <button className="back-link" type="button" onClick={() => setView('dashboard')}>
                <FiArrowLeft /> Повернутися на головну
              </button>
              <div className="report-balance"><span>Баланс:</span><strong>{formatMoney(currentBalance)} UAH</strong></div>
              <div className="month-picker">
                <button type="button" aria-label="Попередній місяць" onClick={() => changeMonth(-1)}><FiChevronLeft /></button>
                <strong>{months[reportMonth]} {reportYear}</strong>
                <button type="button" aria-label="Наступний місяць" onClick={() => changeMonth(1)}><FiChevronRight /></button>
              </div>
            </div>
            <div className="totals-strip">
              <span>Витрати: <strong className="expense-amount">− {formatMoney(monthExpenses)} грн.</strong></span>
              <span>Доходи: <strong className="income-amount">+ {formatMoney(monthIncome)} грн.</strong></span>
            </div>
            <ReportCategories title="Витрати" items={expenseSummary} type="expense" />
            <BarChart title="Витрати за категоріями" items={expenseSummary} tone="expense" />
            <ReportCategories title="Доходи" items={incomeSummary} type="income" />
            <BarChart title="Доходи за категоріями" items={incomeSummary} tone="income" />
          </section>
        )}
      </main>
      {balanceEditor && (
        <div className="modal-backdrop" role="presentation" onMouseDown={(event) => {
          if (event.target === event.currentTarget) setBalanceEditor(false)
        }}>
          <section className="balance-modal" role="dialog" aria-modal="true" aria-labelledby="balance-title">
            <button className="modal-close" type="button" aria-label="Закрити" onClick={() => setBalanceEditor(false)}><FiX /></button>
            <h2 id="balance-title">Поточний баланс</h2>
            <p>Вкажіть суму на рахунку, щоб почати облік.</p>
            <form onSubmit={saveBalance}>
              <label htmlFor="balance-amount">Баланс, UAH</label>
              <input id="balance-amount" type="number" min="0" step="0.01" value={balanceInput} onChange={(event) => setBalanceInput(event.target.value)} autoFocus />
              <button className="button button-primary" type="submit"><FiCheck /> Зберегти</button>
            </form>
          </section>
        </div>
      )}
      {toast && <Toast message={toast} />}
    </div>
  )
}

function summarize(entries: Entry[]) {
  const totals = new Map<string, number>()
  entries.forEach((entry) => totals.set(entry.category, (totals.get(entry.category) ?? 0) + entry.amount))
  return Array.from(totals, ([category, total]) => ({ category, total })).sort((a, b) => b.total - a.total)
}

function monthlySummary(entries: Entry[], type: Entry['type']) {
  const totals = new Map<string, { month: string; total: number }>()
  entries
    .filter((entry) => entry.type === type)
    .forEach((entry) => {
      const entryDate = new Date(`${entry.date}T00:00:00`)
      const key = `${entryDate.getFullYear()}-${String(entryDate.getMonth() + 1).padStart(2, '0')}`
      const current = totals.get(key)
      totals.set(key, {
        month: `${months[entryDate.getMonth()]}, ${entryDate.getFullYear()}`,
        total: (current?.total ?? 0) + entry.amount,
      })
    })
  return Array.from(totals.entries())
    .sort(([first], [second]) => second.localeCompare(first))
    .map(([, summary]) => summary)
    .slice(0, 6)
}

function Brand() {
  return (
    <a className="brand" href="#" aria-label="InvestIQ — головна" onClick={(event) => event.preventDefault()}>
      <span className="brand-mark">IN</span><span>VESTIQ</span>
    </a>
  )
}

function FinanceMark({ kind, className = '' }: { kind: 'bars' | 'wallet' | 'calculator'; className?: string }) {
  return (
    <span className={`finance-mark ${className}`} aria-hidden="true">
      {kind === 'bars' && <FiBarChart2 />}
      {kind === 'wallet' && <FiDollarSign />}
      {kind === 'calculator' && <FiCreditCard />}
    </span>
  )
}

function Toast({ message }: { message: string }) {
  return <div className="toast" role="status"><FiCheck />{message}</div>
}

function ReportCategories({ title, items, type }: { title: string; items: { category: string; total: number }[]; type: Entry['type'] }) {
  return (
    <section className="report-card categories-card">
      <h2><span className="report-arrow">‹</span>{title}<span className="report-arrow">›</span></h2>
      {items.length ? (
        <div className="category-grid">
          {items.map((item, index) => (
            <div className={`category-stat ${index === 0 ? 'featured' : ''}`} key={item.category}>
              <strong>{formatMoney(item.total)}</strong>
              <span className={`category-symbol ${type}`}>{type === 'expense' ? '−' : '+'}</span>
              <span>{item.category}</span>
            </div>
          ))}
        </div>
      ) : <p className="report-empty">За цей місяць операцій ще немає</p>}
    </section>
  )
}

function BarChart({ title, items, tone }: { title: string; items: { category: string; total: number }[]; tone: 'expense' | 'income' }) {
  const max = Math.max(...items.map((item) => item.total), 1)
  return (
    <section className="report-card chart-card">
      <h2>{title}</h2>
      {items.length ? (
        <div className="chart" role="img" aria-label={`${title}: ${items.map((item) => `${item.category} ${formatMoney(item.total)} гривень`).join(', ')}`}>
          <div className="chart-grid">
            {[0, 1, 2, 3, 4].map((line) => <span key={line} />)}
          </div>
          <div className="chart-bars">
            {items.map((item, index) => (
              <div className="chart-column" key={item.category}>
                <span className="chart-value">{formatMoney(item.total)}</span>
                <div className={`chart-bar ${tone} ${index % 2 ? 'soft' : ''}`} style={{ height: `${Math.max(4, (item.total / max) * 100)}%` }} />
                <span className="chart-label">{item.category}</span>
              </div>
            ))}
          </div>
        </div>
      ) : <p className="report-empty">Додайте операції, щоб побачити діаграму</p>}
    </section>
  )
}

export default App

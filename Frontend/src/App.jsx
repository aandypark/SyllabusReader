import Home from './pages/Home'

function App() {
  return (
      <div className="min-h-screen bg-slate-100 text-slate-900">
        <header className="border-b border-slate-200 bg-white">
          <div className="mx-auto max-w-5xl px-4 py-5">
            <p className="text-sm font-medium uppercase tracking-wide text-blue-700">Syllabus Calendar</p>
            <h1 className="mt-1 text-2xl font-semibold">Turn your syllabus into a schedule</h1>
          </div>
        </header>
        <Home />
      </div>
  )
}

export default App

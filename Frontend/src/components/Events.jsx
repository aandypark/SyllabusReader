import { useEffect, useState } from 'react'

const API_BASE_URL = 'http://localhost:5000'

const formatLabel = (value) => value
  .replaceAll('_', ' ')
  .replace(/\b\w/g, (letter) => letter.toUpperCase())

const updateAtPath = (value, path, nextValue) => {
  if (path.length === 0) return nextValue
  const [head, ...tail] = path
  const copy = Array.isArray(value) ? [...value] : { ...value }
  copy[head] = updateAtPath(copy[head], tail, nextValue)
  return copy
}

const blankEvent = () => ({
  title: '',
  date: 'unknown',
  start_time: 'unknown',
  end_time: 'unknown',
  location: 'unknown',
})

const weekdays = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday']

const browserTimeZone = () => Intl.DateTimeFormat().resolvedOptions().timeZone || ''

const ClassSchedule = ({ value, path, onChange }) => {
  const selectedDays = Array.isArray(value.days) ? value.days : []
  const normalizedDays = selectedDays.map((day) => {
    const match = weekdays.find((weekday) => weekday.toLowerCase().startsWith(String(day).toLowerCase()))
    return match || day
  })

  return (
    <div className="col-span-full rounded-lg border border-blue-200 bg-blue-50/50 p-4">
      <h4 className="font-medium text-slate-900">Weekly meeting details</h4>
      <p className="mt-1 text-sm text-slate-600">Enter the first and last meeting dates. The first date must be one of the selected weekdays.</p>
      <fieldset className="mt-4">
        <legend className="mb-2 text-sm font-medium text-slate-700">Meeting days</legend>
        <div className="flex flex-wrap gap-2">
          {weekdays.map((day) => (
            <label key={day} className={`inline-flex cursor-pointer items-center gap-2 rounded-md border px-3 py-2 text-sm ${normalizedDays.includes(day) ? 'border-blue-700 bg-white text-blue-900' : 'border-slate-300 bg-white text-slate-700'}`}>
              <input type="checkbox" checked={normalizedDays.includes(day)} onChange={(event) => {
                const nextDays = event.target.checked
                  ? [...normalizedDays, day].filter((entry) => weekdays.includes(entry))
                  : normalizedDays.filter((entry) => entry !== day)
                onChange([...path, 'days'], weekdays.filter((weekday) => nextDays.includes(weekday)))
              }} />
              {day.slice(0, 3)}
            </label>
          ))}
        </div>
      </fieldset>
      <div className="mt-4 grid gap-4 sm:grid-cols-2">
        <Field name="start_time" value={value.start_time} path={[...path, 'start_time']} onChange={onChange} />
        <Field name="end_time" value={value.end_time} path={[...path, 'end_time']} onChange={onChange} />
        <Field name="start_date" value={value.start_date} path={[...path, 'start_date']} onChange={onChange} />
        <Field name="end_date" value={value.end_date} path={[...path, 'end_date']} onChange={onChange} />
        <Field name="location" value={value.location} path={[...path, 'location']} onChange={onChange} />
        <Field name="time_zone" value={value.time_zone} path={[...path, 'time_zone']} onChange={onChange} />
      </div>
    </div>
  )
}

const Field = ({ name, value, path, onChange }) => {
  const label = typeof name === 'number' ? `Item ${name + 1}` : formatLabel(name)

  if (Array.isArray(value)) {
    const isEventList = ['quizzes', 'deadlines', 'office_hours'].includes(path.at(-1))
    return (
      <fieldset className="mt-4 rounded-lg border border-slate-200 bg-white p-4">
        <legend className="px-2 font-semibold text-slate-800">{label}</legend>
        <div className="space-y-3">
          {value.map((item, index) => (
            <div key={index} className="flex items-start gap-3">
              <div className="min-w-0 flex-1">
                <Field name={index} value={item} path={[...path, index]} onChange={onChange} />
              </div>
              <button type="button" onClick={() => onChange(path, value.filter((_, itemIndex) => itemIndex !== index))} className="mt-2 text-sm text-red-700 hover:underline" aria-label={`Remove ${label} item ${index + 1}`}>
                Remove
              </button>
            </div>
          ))}
        </div>
        <button type="button" onClick={() => onChange(path, [...value, isEventList || (value.length > 0 && typeof value[0] === 'object') ? blankEvent() : ''])} className="mt-3 rounded-md border border-slate-300 px-3 py-1.5 text-sm text-slate-700 hover:bg-slate-50">
          Add {label.toLowerCase()}
        </button>
      </fieldset>
    )
  }

  if (value && typeof value === 'object') {
    const isClassSchedule = path.join('.') === 'course.class_schedule'
    const hiddenScheduleFields = ['days', 'start_time', 'end_time', 'start_date', 'end_date', 'location', 'time_zone']
    return (
      <fieldset className="mt-4 rounded-lg border border-slate-200 bg-slate-50 p-4">
        <legend className="px-2 font-semibold text-slate-800">{label}</legend>
        <div className="grid gap-4 sm:grid-cols-2">
          {isClassSchedule && <ClassSchedule value={value} path={path} onChange={onChange} />}
          {Object.entries(value).map(([key, child]) => (
            isClassSchedule && hiddenScheduleFields.includes(key)
              ? null
              : <Field key={key} name={key} value={child} path={[...path, key]} onChange={onChange} />
          ))}
        </div>
      </fieldset>
    )
  }

  const displayValue = value === 'unknown' || value === null ? '' : String(value ?? '')
  const inputType = name === 'date' || name === 'start_date' || name === 'end_date'
    ? 'date'
    : name === 'start_time' || name === 'end_time'
      ? 'time'
      : 'text'
  const isIsoDate = /^\d{4}-\d{2}-\d{2}$/.test(displayValue)
  const isIsoTime = /^\d{2}:\d{2}$/.test(displayValue)
  const inputValue = (inputType === 'date' && displayValue && !isIsoDate)
    || (inputType === 'time' && displayValue && !isIsoTime)
    ? ''
    : displayValue
  return (
    <label className="flex min-w-0 flex-col gap-1.5 text-sm text-slate-700">
      <span>{label}</span>
      <input
        type={inputType}
        value={inputValue}
        placeholder={inputType === 'date' ? 'Choose a date' : inputType === 'time' ? 'Choose a time' : 'Not provided — enter a value if known'}
        onChange={(event) => onChange(path, event.target.value)}
        className="w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-slate-900 shadow-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
      />
      {inputType === 'date' && displayValue && !isIsoDate && <span className="text-xs text-amber-800">Extracted as “{displayValue}”; select the date to use calendar format.</span>}
      {inputType === 'time' && displayValue && !isIsoTime && <span className="text-xs text-amber-800">Extracted as “{displayValue}”; select the time to use calendar format.</span>}
    </label>
  )
}

const Events = ({ syllabusData, onBack }) => {
  const [reviewData, setReviewData] = useState(() => {
    try {
      const savedReview = sessionStorage.getItem('syllabus-calendar-review')
      if (savedReview) return JSON.parse(savedReview)
    } catch {
      sessionStorage.removeItem('syllabus-calendar-review')
    }
    const data = structuredClone(syllabusData)
    const schedule = data.course?.class_schedule
    if (schedule && typeof schedule === 'object') {
      schedule.days = Array.isArray(schedule.days) ? schedule.days : []
      schedule.start_date ||= 'unknown'
      schedule.end_date ||= 'unknown'
      schedule.time_zone ||= browserTimeZone()
    }
    return data
  })
  const [downloaded, setDownloaded] = useState(false)
  const [isJsonEditorOpen, setIsJsonEditorOpen] = useState(false)
  const [jsonDraft, setJsonDraft] = useState('')
  const [jsonError, setJsonError] = useState('')
  const [googleStatus, setGoogleStatus] = useState(null)
  const [calendarResult, setCalendarResult] = useState(null)
  const [calendarError, setCalendarError] = useState('')
  const [isCreatingEvents, setIsCreatingEvents] = useState(false)
  const [googleMessage] = useState(() => {
    const url = new URL(window.location.href)
    const connected = url.searchParams.has('google_connected')
    const error = url.searchParams.get('google_error')
    if (connected || error) window.history.replaceState({}, '', url.pathname)
    if (connected) return 'Google Calendar is connected. Review your data, then add the events.'
    if (error === 'setup_required') return 'Google Calendar needs setup. Add OAuth credentials and a Flask secret using Backend/GOOGLE_CALENDAR_SETUP.md.'
    if (error === 'cancelled') return 'Google sign-in was cancelled.'
    if (error) return 'Google sign-in did not finish. Try connecting again.'
    return ''
  })

  useEffect(() => {
    sessionStorage.setItem('syllabus-calendar-review', JSON.stringify(reviewData))
  }, [reviewData])

  useEffect(() => {
    let isCurrent = true
    fetch(`${API_BASE_URL}/api/google/status`)
      .then((response) => response.json())
      .then((status) => {
        if (isCurrent) setGoogleStatus(status)
      })
      .catch(() => {
        if (isCurrent) setGoogleStatus({ configured: false, connected: false, unavailable: true })
      })
    return () => { isCurrent = false }
  }, [])

  const handleChange = (path, nextValue) => {
    setReviewData((current) => updateAtPath(current, path, nextValue))
    setDownloaded(false)
  }

  const downloadJson = () => {
    const file = new Blob([JSON.stringify(reviewData, null, 2)], { type: 'application/json' })
    const url = URL.createObjectURL(file)
    const link = document.createElement('a')
    link.href = url
    link.download = 'reviewed-syllabus.json'
    link.click()
    URL.revokeObjectURL(url)
    setDownloaded(true)
  }

  const openJsonEditor = () => {
    setJsonDraft(JSON.stringify(reviewData, null, 2))
    setJsonError('')
    setIsJsonEditorOpen(true)
  }

  const applyJsonDraft = () => {
    try {
      const parsed = JSON.parse(jsonDraft)
      if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
        throw new Error('The JSON must be an object at the top level.')
      }
      setReviewData(parsed)
      setDownloaded(false)
      setJsonError('')
      setIsJsonEditorOpen(false)
    } catch (error) {
      setJsonError(error.message || 'Enter valid JSON before applying your changes.')
    }
  }

  const connectGoogleCalendar = () => {
    sessionStorage.setItem('syllabus-calendar-review', JSON.stringify(reviewData))
    window.location.assign(`${API_BASE_URL}/api/google/auth`)
  }

  const addToGoogleCalendar = async () => {
    setCalendarError('')
    setCalendarResult(null)
    setIsCreatingEvents(true)
    try {
      const response = await fetch(`${API_BASE_URL}/api/calendar/events`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          data: reviewData,
          browser_time_zone: browserTimeZone(),
        }),
      })
      const result = await response.json()
      if (response.status === 401) {
        connectGoogleCalendar()
        return
      }
      if (!response.ok) throw new Error(result.error || 'Could not add events to Google Calendar.')
      setCalendarResult(result)
    } catch (error) {
      setCalendarError(error.message || 'Could not reach the Google Calendar service.')
    } finally {
      setIsCreatingEvents(false)
    }
  }

  return (
    <main className="mx-auto my-8 w-full max-w-5xl px-4">
      <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm sm:p-8">
        <div className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
          <div>
            <h2 className="text-2xl font-semibold text-slate-900">Review extracted details</h2>
          <p className="mt-1 text-sm text-slate-600">Check the extracted details and complete the fields needed to build calendar events.</p>
          </div>
          <button type="button" onClick={onBack} className="self-start rounded-md border border-slate-300 px-3 py-2 text-sm text-slate-700 hover:bg-slate-50">
            Back to syllabus
          </button>
        </div>

        <div className="rounded-lg border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-950">
          Empty fields were unknown in the syllabus. Dates use YYYY-MM-DD and times use your local clock format. Confirm the time zone before exporting.
        </div>

        {isJsonEditorOpen ? (
          <div className="mt-5">
            <label htmlFor="review-json" className="mb-2 block text-sm font-medium text-slate-700">Edit the complete JSON object</label>
            <textarea id="review-json" value={jsonDraft} onChange={(event) => setJsonDraft(event.target.value)} spellCheck="false" className="min-h-[32rem] w-full rounded-lg border border-slate-300 bg-slate-950 p-4 font-mono text-sm leading-6 text-slate-100 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100" />
            {jsonError && <p role="alert" className="mt-2 text-sm text-red-700">{jsonError}</p>}
            <div className="mt-3 flex flex-wrap gap-3">
              <button type="button" onClick={applyJsonDraft} className="rounded-md bg-blue-700 px-4 py-2 text-sm font-medium text-white hover:bg-blue-800">Apply JSON changes</button>
              <button type="button" onClick={() => setIsJsonEditorOpen(false)} className="rounded-md border border-slate-300 px-4 py-2 text-sm text-slate-700 hover:bg-slate-50">Cancel</button>
            </div>
          </div>
        ) : (
          <>
            <div className="mt-5">
              {Object.entries(reviewData).map(([key, value]) => (
                <Field key={key} name={key} value={value} path={[key]} onChange={handleChange} />
              ))}
            </div>
            <button type="button" onClick={openJsonEditor} className="mt-5 rounded-md border border-slate-300 px-4 py-2 text-sm text-slate-700 hover:bg-slate-50">Edit raw JSON</button>
          </>
        )}

        <div className="mt-7 flex flex-wrap items-center gap-3 border-t border-slate-200 pt-5">
          <button type="button" onClick={downloadJson} className="rounded-md bg-blue-700 px-4 py-2.5 font-medium text-white hover:bg-blue-800">
            Download reviewed JSON
          </button>
          {downloaded && <span role="status" className="text-sm text-green-700">Your reviewed JSON is ready.</span>}
        </div>

        <section className="mt-6 rounded-lg border border-slate-200 bg-slate-50 p-4" aria-labelledby="calendar-heading">
          <h3 id="calendar-heading" className="font-semibold text-slate-900">Google Calendar</h3>
          {googleMessage && <p role="status" className="mt-2 text-sm text-blue-800">{googleMessage}</p>}
          {googleStatus?.unavailable && <p role="alert" className="mt-2 text-sm text-red-700">Could not reach the backend. Start the Flask server, then reload this page.</p>}
          {googleStatus && !googleStatus.configured && !googleStatus.unavailable && <p className="mt-2 text-sm text-slate-600">Add your Google OAuth client file and Flask secret to enable Calendar access. See Backend/GOOGLE_CALENDAR_SETUP.md.</p>}
          {googleStatus?.configured && !googleStatus.connected && <p className="mt-2 text-sm text-slate-600">Connect your Google account to add these reviewed events to its primary calendar.</p>}
          {googleStatus?.connected && <p className="mt-2 text-sm text-slate-600">Google Calendar is connected. Events will be added to the primary calendar.</p>}
          <div className="mt-3 flex flex-wrap gap-3">
            {googleStatus?.configured && !googleStatus.connected && (
              <button type="button" onClick={connectGoogleCalendar} className="rounded-md border border-blue-700 px-4 py-2 text-sm font-medium text-blue-800 hover:bg-blue-50">Connect Google Calendar</button>
            )}
            {googleStatus?.connected && (
              <button type="button" onClick={addToGoogleCalendar} disabled={isCreatingEvents} className="rounded-md bg-green-700 px-4 py-2 text-sm font-medium text-white hover:bg-green-800 disabled:cursor-wait disabled:opacity-60">
                {isCreatingEvents ? 'Adding events...' : 'Add events to Google Calendar'}
              </button>
            )}
          </div>
          {calendarError && <p role="alert" className="mt-3 text-sm text-red-700">{calendarError}</p>}
          {calendarResult && (
            <div role="status" className="mt-4 space-y-2 text-sm text-slate-700">
              <p>Added {calendarResult.created.length} event(s). Skipped {calendarResult.ignored.length + calendarResult.already_imported.length} incomplete or previously imported event(s). Failed {calendarResult.failed.length} event(s).</p>
              {calendarResult.created.map((event) => (
                <p key={event.htmlLink || event.summary}>
                  {event.htmlLink ? <a className="text-blue-700 underline" href={event.htmlLink} target="_blank" rel="noreferrer">{event.summary}</a> : event.summary}
                </p>
              ))}
              {[...calendarResult.ignored, ...calendarResult.already_imported, ...calendarResult.failed].map((item, index) => (
                <p key={`${item.source || item.summary}-${index}`} className="text-xs text-slate-600">Skipped {item.source || item.summary}: {item.reason}</p>
              ))}
            </div>
          )}
        </section>
      </section>
    </main>
  )
}

export default Events

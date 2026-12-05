import { useState } from 'react'
import InputField from '../components/InputField'
import Events from '../components/Events'

const loadSavedSyllabus = () => {
  try {
    const saved = sessionStorage.getItem('syllabus-calendar-review')
    return saved ? JSON.parse(saved) : null
  } catch {
    sessionStorage.removeItem('syllabus-calendar-review')
    return null
  }
}

const Home = () => {
  const [syllabusData, setSyllabusData] = useState(loadSavedSyllabus)

  const startReview = (data) => {
    sessionStorage.removeItem('syllabus-calendar-review')
    setSyllabusData(data)
  }

  const returnToInput = () => {
    sessionStorage.removeItem('syllabus-calendar-review')
    setSyllabusData(null)
  }

  return (
    <div>
      {!syllabusData ? (
        <InputField onUpload={startReview} />
      ) : (
        <Events syllabusData={syllabusData} onBack={returnToInput} />
      )}
    </div>
  )
}

export default Home

import { useState } from 'react'
import Home from './pages/Home'
import Answer from './pages/Answer'
import InputField from './components/InputField'
import { BrowserRouter as Router, Routes, Route, Link } from 'react-router-dom';

function App() {
  return (
      <div class="bg-blue-400">
        <div class="bg-black">
          <h1>
            Syllabus Calendar
          </h1>
          <img />
        </div>
        <InputField />
      </div>
  )
}

export default App

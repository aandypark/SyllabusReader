import { useState } from 'react'
import Home from './pages/Home'
import Answer from './pages/Answer'
import InputField from './components/InputField'
import { BrowserRouter as Router, Routes, Route, Link } from 'react-router-dom';

function App() {
  return (
      <div className="bg-blue-200 w-full h-full min-h-screen">
        <div className="flex justify-center items-center">
          <h1 className="text-center text-4xl my-4">
            Syllabus Calendar
          </h1>
          <img />
        </div>

        <InputField />
      </div>
  )
}

export default App

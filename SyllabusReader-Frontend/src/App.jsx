import { useState } from 'react'
import Home from './pages/home'
import Answer from './pages/Answer'
import { BrowserRouter as Router, Routes, Route, Link } from 'react-router-dom';

function App() {
  return (
    <Router>
      <div>
        <nav>
          <Link to="/">Home</Link>
          <Link to="/answer"> Answer</Link>
        </nav>        
        <Routes>
          <Route path='/' element={<Home />} />
          <Route path='/answer' element={<Answer />} />
        </Routes>
      </div>
    </Router>
  )
}

export default App

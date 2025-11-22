import React from 'react'
import { useState, useEffect } from 'react'

const home = () => {
  const [input, setInput] = useState('');

  const handleInput = (e) => {
    setInput(e.target.value)
  }
  const handleClick = async () => {
    alert(input)
    try {
      const response = await
      fetch("http://localhost:5000/api/syllabus", {
        method: "POST",
        headers: {"Content-Type": "text/plain"},
        body: input
      })
      .then()
      .then(setInput(""))
      }
      catch(error) {
      console.error("Error", error);
    }
  }
    
  return (
    <div>
      <div>
        <h1 id="head">
          Stick your syllabus in
        </h1>
      </div>
      <input type="text" id="searchBar" onChange={handleInput} value={input} />
      <button id="button2" onClick={handleClick}>Enter</button>
    </div>
  )
}

export default home;
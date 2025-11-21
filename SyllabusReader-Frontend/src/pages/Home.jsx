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
      const reponse = await fetch('http://localhost:5000/api/text', {
        method: 'POST',
        headers: {'Content-Type': 'text/plain'}
        });
        const result = await Response.json();
        console.log(result);
      }
      catch (error) {
        console.log('Error: ', error);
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
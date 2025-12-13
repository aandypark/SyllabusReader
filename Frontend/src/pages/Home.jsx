import React from 'react'
import { useState, useEffect } from 'react'

const home = () => {
  const [input, setInput] = useState('');
  const [parsedSyllabus, setSyllabus] = useState('');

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
        });
        const syllabusData = await response.json();
        setSyllabus(syllabusData);

        (setInput(""));
        }
    catch(error) {
        console.error("Error", error);
    }


  }
    
  return (
    <div id="home">
      <div>
        <h1 id="head">

        </h1>
      </div>

        <h3>{parsedSyllabus.message}</h3>
        <pre>{parsedSyllabus.data}</pre>

      <input type="text" id="searchBar" onChange={handleInput} value={input} />
      <button id="button2" onClick={handleClick}>Enter</button>
    </div>
  )
}

export default home;
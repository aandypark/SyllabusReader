import React from 'react'
import {useState} from 'react'


const InputField = () => {
    const [uploadMethod, setUploadMethod] = useState('paste');
    const [text, setText] = useState('');

    return (
    <div className="input-container">
      <div className="input-box">
        <h2>Upload Your Syllabus</h2>

        <div className="button-group">
                <button onClick={() => setUploadMethod('paste')}>
                    Paste Text
                </button>
                <button onClick={() => setUploadMethod('upload')}>
                    Upload a File
                </button>
        </div>
        {uploadMethod == "paste" ? (
            <input type="text" onChange={(e) => {setText(e.target.value)}} value={text} />
        ) :  (
            <p>not</p>
        )}
        

        </div>
    </div>
  )
}

export default InputField
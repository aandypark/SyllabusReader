import React from 'react'
import {useState} from 'react'


const InputField = ({ onUpload }) => {
    const [uploadMethod, setUploadMethod] = useState('paste');
    const [text, setText] = useState('');
    const [parsedSyllabus, setSyllabus] = useState('');


    const handleClick = async () => {
        alert(text)
        try {
        const response = await
            fetch("http://localhost:5000/api/syllabus", {
            method: "POST",
            headers: {"Content-Type": "text/plain"},
            body: text
            });
            const syllabusData = await response.json();
            setSyllabus(syllabusData);

            (setText(""));
            //sets isUploaded to true so that the page shows the events and calendar in Home page
            onUpload();
            }
        catch(error) {
            console.error("Error", error);
        }
    }

    return (
    <div className="flex justify-center items-center">
      <div className="h-full w-full px-3xl py-5 mx-10 bg-white border-2 border-gray-500 rounded-lg shadow-lg">
        <h2 className="text-center my-2 text-2xl">Upload Your Syllabus</h2>

        <div className="flex justify-center items-center max-w-md mx-auto h-10 bg-gray-500 rounded-2xl">
                <button className="rounded w-32 border-2 border-black bg-white mx-2" onClick={() => setUploadMethod('paste')}>
                    Paste Text
                </button>
                <button className="rounded w-32 border-2 border-black bg-white mx-2" onClick={() => setUploadMethod('upload')}>
                    Upload a File
                </button>
        </div>
        <div className="flex justify-center items-center p-2">
            {uploadMethod == "paste" ? (
                <input className="w-full min-h-100 border-black border-2 bg-gray-200 rounded-lg p-10" type="text" onChange={(e) => {setText(e.target.value)}} value={text} />
            ) : (
                <p>not</p>
            )}
        </div>

        <div className="flex justify-center">
          <button className="bg-amber-400 hover:border-blue-400 px-6 py-2 rounded" onClick={handleClick}>
              Upload Syllabus
          </button>
        </div>

        <h3>{parsedSyllabus.message}</h3>
        <pre>{parsedSyllabus.data}</pre>

        </div>
    </div>
  )
}

export default InputField
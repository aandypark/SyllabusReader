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
      <div className="h-80 w-full p-1 bg-white border-2 border-gray-500 rounded-lg shadow-lg m-5">
        <h2 className="text-center m-y-2">Upload Your Syllabus</h2>

        <div className="flex justify-center items-center w-full h-10 m-x-3 bg-gray-500 rounded-2xl">
                <button className="rounded w-50 border-2 border-black bg-white" onClick={() => setUploadMethod('paste')}>
                    Paste Text
                </button>
                <button className="rounded w-50 border-2 border-black bg-white" onClick={() => setUploadMethod('upload')}>
                    Upload a File
                </button>
        </div>
        <div className="flex justify-center items-center p-2">
            {uploadMethod == "paste" ? (
                <input className="border-black border-2" type="text" onChange={(e) => {setText(e.target.value)}} value={text} />
            ) : (
                <p>not</p>
            )}
        </div>

        <button class="bg-amber-400 hover:border-blue-400" onClick={handleClick}>
            Upload Syllabus
        </button>

        <h3>{parsedSyllabus.message}</h3>
        <pre>{parsedSyllabus.data}</pre>

        </div>
    </div>
  )
}

export default InputField
import { useState } from 'react'

const InputField = ({ onUpload }) => {
    const [uploadMethod, setUploadMethod] = useState('paste');
    const [text, setText] = useState('');
    const [error, setError] = useState('');
    const [isLoading, setIsLoading] = useState(false);

    const handleClick = async (event) => {
        event.preventDefault();
        if (!text.trim()) {
            setError('Paste the syllabus text before continuing.');
            return;
        }

        setError('');
        setIsLoading(true);
        try {
            const response = await fetch("http://localhost:5000/api/syllabus", {
            method: "POST",
            headers: {"Content-Type": "text/plain"},
            body: text
            });
            const responseBody = await response.json();
            if (!response.ok) {
                throw new Error(responseBody.error || 'The syllabus could not be processed.');
            }

            // Accept the parsed object from Flask and the older string format.
            const parsedData = typeof responseBody.data === 'string'
                ? JSON.parse(responseBody.data)
                : responseBody.data;
            if (!parsedData || typeof parsedData !== 'object' || Array.isArray(parsedData)) {
                throw new Error('The backend response did not contain a JSON object.');
            }
            onUpload(parsedData);
        } catch (requestError) {
            console.error("Syllabus processing failed", requestError);
            setError(requestError instanceof SyntaxError
                ? 'The backend returned data that was not valid JSON. Please try again.'
                : requestError.message || 'Could not connect to the syllabus service.');
        } finally {
            setIsLoading(false);
        }
    }

    return (
      <main className="mx-auto my-8 w-full max-w-5xl px-4">
        <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm sm:p-8">
          <h2 className="text-xl font-semibold">Add your syllabus</h2>
          <p className="mt-1 text-sm text-slate-600">Paste the syllabus text to extract classes, exams, and deadlines.</p>

          <div className="mt-5 inline-flex rounded-lg bg-slate-100 p-1">
            <button type="button" aria-pressed={uploadMethod === 'paste'} className={`rounded-md px-4 py-2 text-sm ${uploadMethod === 'paste' ? 'bg-white font-medium text-slate-900 shadow-sm' : 'text-slate-600'}`} onClick={() => setUploadMethod('paste')}>
              Paste text
            </button>
            <button type="button" aria-pressed={uploadMethod === 'upload'} className={`rounded-md px-4 py-2 text-sm ${uploadMethod === 'upload' ? 'bg-white font-medium text-slate-900 shadow-sm' : 'text-slate-600'}`} onClick={() => setUploadMethod('upload')}>
              Upload a file
            </button>
          </div>

          <div className="mt-4">
            {uploadMethod === 'paste' ? (
              <textarea aria-label="Syllabus text" className="min-h-64 w-full resize-y rounded-lg border border-slate-300 bg-white p-4 text-sm leading-6 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100" onChange={(event) => setText(event.target.value)} value={text} placeholder="Paste your syllabus here" />
            ) : (
              <p className="rounded-lg border border-dashed border-slate-300 bg-slate-50 p-6 text-sm text-slate-600">File upload is not connected yet. Paste the syllabus text to continue.</p>
            )}
          </div>

          <div className="mt-4 flex flex-wrap items-center gap-4">
            <button className="rounded-md bg-blue-700 px-4 py-2.5 text-sm font-medium text-white hover:bg-blue-800 disabled:cursor-not-allowed disabled:opacity-60" onClick={handleClick} disabled={isLoading || uploadMethod !== 'paste'}>
              {isLoading ? 'Reading syllabus...' : 'Review extracted details'}
            </button>
            {error && <p role="alert" className="text-sm text-red-700">{error}</p>}
          </div>
        </section>
      </main>
    )
}

export default InputField

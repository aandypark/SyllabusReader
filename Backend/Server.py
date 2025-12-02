from flask import Flask, request, jsonify
from flask_cors import CORS
from groq import Groq

app = Flask(__name__)
CORS(app)
with open('apiKey.txt') as file:
    key = file.read()
client = Groq(api_key=key)


@app.route('/api/syllabus', methods=['POST'])
def receive_syllabus():
    syllabus_text = request.get_data(as_text=True)
    print(f"Received syllabus: {syllabus_text}")
    
    with open('prompt.txt') as promptFile:
        prompt = promptFile.read()

    chat_completion = client.chat.completions.create(
        messages=[
            {
                "role": "user",
                "content": f"{prompt}, {syllabus_text}"
            }
        ],
        model="llama-3.3-70b-versatile",
    )

    print(chat_completion.choices[0].message.content)


    return jsonify({
        'message': 'Syllabus received successfully',
        'data': chat_completion.choices[0].message.content
    })

@app.route('/api/users', methods=['POST'])
def postData():
    print("hello world")

if __name__ == '__main__':
    app.run(debug=True, port=5000)
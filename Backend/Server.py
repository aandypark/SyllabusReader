from flask import Flask, request, jsonify
from flask_cors import CORS
from groq import Groq

app = Flask(__name__)
CORS(app)

@app.route('/api/syllabus', methods=['POST'])
def receive_syllabus():
    syllabus_text = request.get_data(as_text=True)
    print(f"Received syllabus: {syllabus_text}")
    
    with open('apiKey.txt') as file:
        key = file.read()

    return jsonify({
        'message': 'Syllabus received successfully',
        'data': syllabus_text
    })

@app.route('api/users', methods=['POST'])
def

if __name__ == '__main__':
    app.run(debug=True, port=5000)
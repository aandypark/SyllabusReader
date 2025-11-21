from flask import Flask
from flask_cors import CORS

app = Flask(__name__)

@app.route("/api/data", methods=['POST'])
def  recieveSyllabus():
    data = request
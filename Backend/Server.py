import json
import os
import re
from pathlib import Path
from urllib.parse import urlencode

from flask import Flask, request, jsonify, redirect, session
from flask_cors import CORS
from groq import Groq
from google.auth.transport.requests import Request as GoogleAuthRequest
from google.oauth2.credentials import Credentials
from google_auth_oauthlib.flow import Flow
from googleapiclient.discovery import build
from calendar_service import build_calendar_events, insert_calendar_events

app = Flask(__name__)
CORS(app)
BASE_DIR = Path(__file__).resolve().parent
app.secret_key = os.environ.get("FLASK_SECRET_KEY")
GOOGLE_SCOPE = "https://www.googleapis.com/auth/calendar.events"
GOOGLE_CREDENTIALS_FILE = Path(os.environ.get(
    "GOOGLE_CLIENT_SECRETS_FILE", BASE_DIR / "credentials.json"
))
GOOGLE_TOKEN_FILE = Path(os.environ.get("GOOGLE_TOKEN_FILE", BASE_DIR / "token.json"))
GOOGLE_REDIRECT_URI = os.environ.get(
    "GOOGLE_REDIRECT_URI", "http://localhost:5000/api/google/callback"
)
FRONTEND_URL = os.environ.get("FRONTEND_URL", "http://localhost:5173")

with open(BASE_DIR / 'apiKey.txt', encoding='utf-8') as file:
    key = file.read()
client = Groq(api_key=key)


@app.route('/api/syllabus', methods=['POST'])
def receive_syllabus():
    syllabus_text = request.get_data(as_text=True)
    with open(BASE_DIR / 'prompt.txt', encoding='utf-8') as promptFile:
        prompt = promptFile.read()

    chat_completion = client.chat.completions.create(
        messages=[
            {
                "role": "user",
                "content": f"{prompt}, {syllabus_text}"
            }
        ],
        model="openai/gpt-oss-120b",
    )

    model_output = chat_completion.choices[0].message.content.strip()
    # The prompt requests raw JSON, but remove a code fence if the model adds one.
    model_output = re.sub(r'^```(?:json)?\s*|\s*```$', '', model_output, flags=re.IGNORECASE)
    try:
        syllabus_data = json.loads(model_output)
    except json.JSONDecodeError:
        app.logger.exception("The model returned invalid JSON")
        return jsonify({
            'error': 'The syllabus parser returned invalid JSON. Please try again.'
        }), 502

    if not isinstance(syllabus_data, dict):
        return jsonify({
            'error': 'The syllabus parser response must be a JSON object.'
        }), 502


    return jsonify({
        'message': 'Syllabus received successfully',
        'data': syllabus_data
    })


def google_oauth_configured():
    return bool(app.secret_key and GOOGLE_CREDENTIALS_FILE.is_file())


def google_flow(state=None, code_verifier=None):
    flow = Flow.from_client_secrets_file(
        str(GOOGLE_CREDENTIALS_FILE),
        scopes=[GOOGLE_SCOPE],
        state=state,
        code_verifier=code_verifier,
        autogenerate_code_verifier=code_verifier is None,
    )
    flow.redirect_uri = GOOGLE_REDIRECT_URI
    return flow


def load_google_credentials():
    if not GOOGLE_TOKEN_FILE.is_file():
        return None
    try:
        credentials = Credentials.from_authorized_user_file(
            str(GOOGLE_TOKEN_FILE), [GOOGLE_SCOPE]
        )
        if credentials.expired and credentials.refresh_token:
            credentials.refresh(GoogleAuthRequest())
            GOOGLE_TOKEN_FILE.write_text(credentials.to_json(), encoding='utf-8')
        return credentials if credentials and credentials.valid else None
    except Exception as error:
        app.logger.warning("Unable to read saved Google credentials: %s", error)
        return None


@app.get('/api/google/status')
def google_status():
    return jsonify({
        'configured': google_oauth_configured(),
        'connected': load_google_credentials() is not None,
    })


@app.get('/api/google/auth')
def google_auth():
    if not google_oauth_configured():
        return redirect(f"{FRONTEND_URL}/?{urlencode({'google_error': 'setup_required'})}")
    flow = google_flow()
    authorization_url, state = flow.authorization_url(
        access_type='offline',
        include_granted_scopes='true',
        prompt='consent',
    )
    session['google_oauth_state'] = state
    session['google_oauth_code_verifier'] = flow.code_verifier
    return redirect(authorization_url)


@app.get('/api/google/callback')
def google_callback():
    if request.args.get('error'):
        session.pop('google_oauth_state', None)
        session.pop('google_oauth_code_verifier', None)
        return redirect(f"{FRONTEND_URL}/?{urlencode({'google_error': 'cancelled'})}")
    state = session.pop('google_oauth_state', None)
    code_verifier = session.pop('google_oauth_code_verifier', None)
    if not state:
        return redirect(f"{FRONTEND_URL}/?{urlencode({'google_error': 'missing_state'})}")
    if not code_verifier:
        return redirect(f"{FRONTEND_URL}/?{urlencode({'google_error': 'authorization_failed'})}")
    try:
        flow = google_flow(state=state, code_verifier=code_verifier)
        flow.fetch_token(authorization_response=request.url)
        GOOGLE_TOKEN_FILE.write_text(flow.credentials.to_json(), encoding='utf-8')
    except Exception:
        app.logger.exception("Google Calendar authorization failed")
        return redirect(f"{FRONTEND_URL}/?{urlencode({'google_error': 'authorization_failed'})}")
    return redirect(f"{FRONTEND_URL}/?{urlencode({'google_connected': '1'})}")


@app.post('/api/calendar/events')
def create_calendar_events():
    body = request.get_json(silent=True) or {}
    syllabus_data = body.get('data')
    if not isinstance(syllabus_data, dict):
        return jsonify({'error': 'Request must include reviewed syllabus JSON in "data".'}), 400

    credentials = load_google_credentials()
    if not credentials:
        return jsonify({'error': 'Connect Google Calendar before creating events.'}), 401

    browser_time_zone = body.get('browser_time_zone', '')
    calendar_events, ignored = build_calendar_events(
        syllabus_data,
        browser_time_zone=browser_time_zone,
    )
    if not calendar_events:
        return jsonify({
            'created': [],
            'already_imported': [],
            'failed': [],
            'ignored': ignored,
            'message': 'No complete calendar events were found in the reviewed JSON.',
        })

    try:
        service = build('calendar', 'v3', credentials=credentials, cache_discovery=False)
    except Exception:
        app.logger.exception("Unable to initialize Google Calendar API client")
        return jsonify({'error': 'Could not connect to Google Calendar. Please reconnect and try again.'}), 502
    created, already_imported, failed = insert_calendar_events(service, calendar_events)
    return jsonify({
        'created': created,
        'already_imported': already_imported,
        'failed': failed,
        'ignored': ignored,
    })

@app.route('/api/users', methods=['POST'])
def postData():
    print("hello world")

if __name__ == '__main__':
    app.run(debug=True, port=5000)

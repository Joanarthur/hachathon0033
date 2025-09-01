from flask import Flask, render_template, request, jsonify
from flask_sqlalchemy import SQLAlchemy
from datetime import datetime
import os, requests
from dotenv import load_dotenv

load_dotenv()

app = Flask(__name__, static_folder='../static', template_folder='../templates')

DATABASE_URL = os.getenv('DATABASE_URL', f"sqlite:///{os.path.join(os.path.dirname(__file__), 'flashcards.db')}")
app.config['SQLALCHEMY_DATABASE_URI'] = DATABASE_URL
app.config['SQLALCHEMY_TRACK_MODIFICATIONS'] = False
db = SQLAlchemy(app)

class Flashcard(db.Model):
    id = db.Column(db.Integer, primary_key=True)
    question = db.Column(db.Text, nullable=False)
    answer = db.Column(db.Text, nullable=False)
    created_at = db.Column(db.DateTime, default=datetime.utcnow)

    def to_dict(self):
        return {
            'id': self.id,
            'question': self.question,
            'answer': self.answer,
            'created_at': self.created_at.isoformat()
        }

with app.app_context():
    db.create_all()

def local_fallback_generator(text):
    import re
    sentences = re.split(r'[\n\.?]+', text.strip())
    qa = []
    for s in sentences:
        s = s.strip()
        if len(s) < 20:
            continue
        if ' is ' in s.lower():
            parts = s.split(' is ', 1)
            q = f"What is {parts[0].strip()}?"
            a = parts[1].strip()
        else:
            q = f"Explain: {s[:60]}..."
            a = s
        qa.append({'question': q, 'answer': a})
        if len(qa) >= 12:
            break
    if not qa:
        qa = [{'question': 'What is this note about?', 'answer': text[:300]}]
    return qa

def hf_generate_qa(text, hf_api_key=None):
    if not hf_api_key:
        return local_fallback_generator(text)
    headers = {"Authorization": f"Bearer {hf_api_key}", "Accept": "application/json"}
    payload = {"inputs": text}
    try:
        resp = requests.post(
            "https://api-inference.huggingface.co/models/facebook/bart-large-cnn",
            headers=headers,
            json=payload,
            timeout=30
        )
        if resp.ok:
            data = resp.json()
            if isinstance(data, list) and 'summary_text' in data[0]:
                summary = data[0]['summary_text']
                return local_fallback_generator(summary)
        return local_fallback_generator(text)
    except:
        return local_fallback_generator(text)

@app.route('/')
def index():
    cards = Flashcard.query.order_by(Flashcard.created_at.desc()).limit(50).all()
    return render_template('index.html', cards=[c.to_dict() for c in cards])

@app.route('/generate', methods=['POST'])
def generate():
    notes = request.json.get('notes','').strip()
    if not notes:
        return jsonify({'error':'No notes provided'}), 400
    hf_key = os.getenv('HUGGINGFACE_API_KEY') or None
    qa = hf_generate_qa(notes, hf_key)
    return jsonify({'qa': qa})

@app.route('/save', methods=['POST'])
def save():
    qa = request.json.get('qa', [])
    saved = []
    for item in qa:
        q = (item.get('question') or '').strip()
        a = (item.get('answer') or '').strip()
        if not q or not a:
            continue
        card = Flashcard(question=q, answer=a)
        db.session.add(card)
        saved.append(card)
    db.session.commit()
    return jsonify({'saved':[c.to_dict() for c in saved]})

@app.route('/api/cards')
def api_cards():
    cards = Flashcard.query.order_by(Flashcard.created_at.desc()).all()
    return jsonify({'cards':[c.to_dict() for c in cards]})

app = app  # required for Vercel

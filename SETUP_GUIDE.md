# VS Code में प्रोजेक्ट चलाने की Step-by-Step गाइड (Windows)

## 0. पहले check करो
VS Code खोलो → **Terminal → New Terminal**। Terminal के ऊपर `+` के पास वाले arrow से **Command Prompt** चुनो (PowerShell में `npm` अक्सर block होता है)। फिर:

```
python --version
node -v
psql --version
```

- Python 3.11 से 3.13 (मैंने 3.13 पर test किया है)
- Node 20.19 या 22.12 से ऊपर (22 पर test किया है)
- PostgreSQL 14+ (16 पर test किया है)। अगर `psql` not recognized आए पर PostgreSQL installed है, तो कोई दिक्कत नहीं, आगे बढ़ो।
- PostgreSQL install करते समय जो **postgres user का password** रखा था, वो याद रखो।

VS Code extensions (optional): **Python**, **ES7+ React snippets**, **PostgreSQL**।

## 1. प्रोजेक्ट को VS Code में लाओ
1. `campus-issue-system.zip` पर right click → **Extract All** (जैसे `D:\Projects`)
2. VS Code → **File → Open Folder** → `campus-issue-system` folder चुनो (जिसमें `backend` और `frontend` दोनों दिखें)

## 2. Backend setup (Terminal 1)

```
cd backend
python -m venv venv
venv\Scripts\activate
pip install -r requirements.txt
copy .env.example .env
```

अब VS Code में `backend/.env` खोलो और दो लाइन बदलो, फिर **Ctrl+S**:

```
DB_PASSWORD=तुम्हारा_postgres_password
SECRET_KEY=कोई_भी_40_से_ज्यादा_अक्षर_का_random_text
```

Database और demo data बनाओ (database अपने आप बन जाता है, pgAdmin खोलने की जरूरत नहीं):

```
python seed.py
```

Server चालू करो:

```
uvicorn app.main:app --reload
```

`Application startup complete` दिखे तो backend तैयार है। Check: http://localhost:8000/docs

**इस terminal को बंद मत करना।**

## 3. Frontend setup (Terminal 2)
Terminal में `+` दबाकर नया **Command Prompt** खोलो:

```
cd frontend
npm install
npm run dev
```

Browser में खोलो: **http://localhost:5173**

## 4. Demo accounts (सबका password: `Campus@123`)

| Role | Email |
| --- | --- |
| Admin | admin@campus.edu |
| Student | student@campus.edu, student2@campus.edu |
| Staff | electrical@campus.edu, carpentry@campus.edu, housekeeping@campus.edu, plumbing@campus.edu, it@campus.edu, general@campus.edu |

## 5. अगली बार सिर्फ इतना
Terminal 1: `cd backend` → `venv\Scripts\activate` → `uvicorn app.main:app --reload`
Terminal 2: `cd frontend` → `npm run dev`

Demo data फिर से fresh करना हो: `python seed.py --reset` (सारा पुराना data delete हो जाएगा)।

## 6. Viva / Demo का order (लगभग 5 मिनट)
तीनों role एक साथ दिखाने के लिए तीन अलग browser या अलग profile खोलो। एक ही browser की tabs में login share होता है।

1. **Student:** Report an issue → Title `Ceiling fan not working`, Description `The ceiling fan is not working and the room is very hot.`, Location `Room 204`। दाईं तरफ AI suggestion और "Similar open issues" दिखाओ → Submit।
2. **Admin:** Updates में notification → complaint खोलो → similar complaint दिखाओ → Save review → Assign → Electrical Staff।
3. **Staff** (electrical@): My tasks → Start work → note लिखो → Mark resolved।
4. **Student:** Confirm fixed and close → पूरी History दिखाओ।
5. **Admin:** Dashboard → overdue, average resolution time, repeated problems।

## 7. Optional: Gemini AI जोड़ना
बिना इसके भी सब चलता है (built-in AI)। जोड़ना हो तो Google AI Studio (aistudio.google.com) से API key लो, `backend/.env` में `GEMINI_API_KEY=` के आगे paste करो, backend restart करो। Complaint पेज पर **Engine: gemini** दिखना चाहिए। अगर `built-in` दिखे तो key या model name (`GEMINI_MODEL`) check करो।
**ध्यान:** यह हिस्सा असली key के साथ test नहीं हुआ है। Demo से पहले खुद check कर लेना। Key कभी GitHub पर मत डालना।

## 8. हर file का काम

| File | काम |
| --- | --- |
| backend/app/main.py | FastAPI app शुरू करता है, routes जोड़ता है |
| backend/app/config.py | .env से settings, SLA के घंटे |
| backend/app/database.py | PostgreSQL connection |
| backend/app/models.py | Tables: departments, users, complaints, status_history, notifications |
| backend/app/schemas.py | Input validation और API response का format |
| backend/app/security.py | Password hashing (scrypt), JWT token, role check |
| backend/app/ai.py | Category (Naive Bayes), priority (rules), similar issues (TF-IDF), Gemini optional |
| backend/app/routers/auth.py | Register, login |
| backend/app/routers/complaints.py | Submit, list, review, assign, status workflow |
| backend/app/routers/admin.py | Dashboard analytics, staff creation, deactivation/reactivation, notifications |
| backend/seed.py | Database और demo data |
| backend/tests/test_api.py | 12 automatic tests (`python -m pytest`) |
| frontend/src/App.tsx | Pages के routes, role के हिसाब से |
| frontend/src/api.ts | Backend को call करने का function |
| frontend/src/pages/ | Login, Complaints, NewComplaint, ComplaintPage, Dashboard, Staff |
| frontend/src/components/ | Top bar + notifications, badges |
| frontend/src/styles.css | पूरा design |
| frontend/vite.config.ts | `/api` को backend (port 8000) पर भेजता है |

## 9. Error आए तो

| Error | हल |
| --- | --- |
| password authentication failed | `.env` में DB_PASSWORD गलत है |
| connection refused (port 5432) | Windows → Services → postgresql → Start। Port अलग हो तो DB_PORT बदलो |
| 'python' is not recognized | `py` लिखकर try करो |
| running scripts is disabled | PowerShell की जगह Command Prompt terminal use करो |
| ModuleNotFoundError | पहले `venv\Scripts\activate` करो, terminal में `(venv)` दिखना चाहिए |
| Cannot reach the server / Server error | Backend वाला terminal चालू नहीं है |
| port 8000 already in use | पुराना backend terminal बंद करो |

## 10. GitHub पर डालना
पहले GitHub पर खाली repository बनाओ, फिर project के main folder में:

```
git init
git add .
git commit -m "Campus issue resolution system"
git branch -M main
git remote add origin https://github.com/<username>/campus-issue-system.git
git push -u origin main
```

`.gitignore` की वजह से `.env`, `venv`, `node_modules` upload नहीं होंगे।

## 11. Viva में पूछे जा सकने वाले सवाल
- **AI कैसे काम करता है?** Category के लिए Multinomial Naive Bayes, जो `ai.py` के छोटे sample sentences पर train होता है। Priority keyword rules से। Similar complaints TF-IDF + cosine similarity से, same location पर थोड़ा extra score।
- **क्या यह deep learning है?** नहीं। Built-in engine simple और explainable है। Gemini optional है।
- **Accuracy कितनी है?** बड़े labelled dataset पर measure नहीं की है। इसलिए admin हर suggestion check करता है। कोई percentage खुद से मत बताना।
- **Security?** Passwords hashed (scrypt), JWT login, हर API पर role check, public signup सिर्फ student का।
- **Real-time updates?** हर 10 second में polling। WebSocket future scope है।

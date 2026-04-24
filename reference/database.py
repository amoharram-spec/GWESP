import sqlite3
import os

DB_FILENAME = 'app.db'

def get_db_connection():
    conn = sqlite3.connect(DB_FILENAME)
    conn.row_factory = sqlite3.Row
    return conn

def init_db():
    conn = get_db_connection()
    c = conn.cursor()
    
    # 1. Questions Table
    c.execute('''
        CREATE TABLE IF NOT EXISTS questions (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            question_text TEXT NOT NULL,
            field_type TEXT NOT NULL,
            char_count_limit INTEGER,
            is_required BOOLEAN DEFAULT 1,
            options TEXT,
            target_school TEXT DEFAULT 'ALL' -- 'ALL', 'SEAS', or 'CCAS_GWSPH'
        )
    ''')
    
    # 2. Submissions Table
    c.execute('''
        CREATE TABLE IF NOT EXISTS submissions (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            applicant_name TEXT NOT NULL,
            gwid TEXT NOT NULL,
            submitted_at DATETIME DEFAULT CURRENT_TIMESTAMP,
            answers_json TEXT NOT NULL
        )
    ''')

    # 3. Users Table (Now with school tracking)
    c.execute('''
        CREATE TABLE IF NOT EXISTS users (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            username TEXT UNIQUE NOT NULL,
            password TEXT NOT NULL,
            role TEXT NOT NULL,
            school TEXT DEFAULT 'NONE' -- 'SEAS', 'CCAS', 'GWSPH', or 'NONE' (for Admin)
        )
    ''')

    # Seed Admin
    c.execute('SELECT COUNT(*) FROM users')
    if c.fetchone()[0] == 0:
        c.execute('''
            INSERT INTO users (username, password, role, school)
            VALUES (?, ?, ?, ?)
        ''', ("admin@gwu.edu", "password123", "admin", "NONE"))

    # Seed Custom Questions by School!
    c.execute('SELECT COUNT(*) FROM questions')
    if c.fetchone()[0] == 0:
        default_questions = [
            # Global Questions
            ("Full Legal Name", "text", None, True, None, "ALL"),
            ("GWID", "text", None, True, None, "ALL"),
            ("Current GPA", "text", None, True, None, "ALL"),
            ("Why Early Selection? What will you do differently?", "textarea", 1500, True, None, "ALL"),
            
            # Recommender Emails (Global vs School Config)
            ("General Recommender 1 Email", "text", None, True, None, "ALL"),
            ("General Recommender 2 Email", "text", None, True, None, "ALL"),
            ("GWU Science Professor Recommender Email", "text", None, True, None, "CCAS_GWSPH"),
            ("Engineering Professor Recommender Email", "text", None, True, None, "SEAS"),
            
            # School-specific Essays
            ("How will your engineering background help you in your medical career?", "textarea", 1500, True, None, "SEAS")
        ]
        c.executemany('''
            INSERT INTO questions (question_text, field_type, char_count_limit, is_required, options, target_school)
            VALUES (?, ?, ?, ?, ?, ?)
        ''', default_questions)

    conn.commit()
    conn.close()

def get_questions_for_school(school):
    conn = get_db_connection()
    c = conn.cursor()
    # E.g. If school is CCAS, return 'ALL' and 'CCAS_GWSPH'
    target = 'SEAS' if school == 'SEAS' else 'CCAS_GWSPH'
    
    # If Admin is requesting, give them everything to edit
    if school == 'ALL' or school == 'NONE':
        c.execute("SELECT * FROM questions ORDER BY id")
    else:
        c.execute('''
            SELECT * FROM questions 
            WHERE target_school = 'ALL' OR target_school = ? 
            ORDER BY id
        ''', (target,))
        
    rows = c.fetchall()
    conn.close()
    return [dict(ix) for ix in rows]

def add_question(data):
    conn = get_db_connection()
    c = conn.cursor()
    c.execute('''
        INSERT INTO questions (question_text, field_type, char_count_limit, is_required, target_school)
        VALUES (?, ?, ?, ?, ?)
    ''', (data.get('question_text'), data.get('field_type'), data.get('char_count_limit'), data.get('is_required'), data.get('target_school', 'ALL')))
    conn.commit()
    conn.close()

def delete_question(question_id):
    conn = get_db_connection()
    c = conn.cursor()
    c.execute("DELETE FROM questions WHERE id = ?", (question_id,))
    conn.commit()
    conn.close()

def register_user(username, password, school, role="student"):
    conn = get_db_connection()
    c = conn.cursor()
    try:
        c.execute('''
            INSERT INTO users (username, password, role, school)
            VALUES (?, ?, ?, ?)
        ''', (username, password, role, school))
        conn.commit()
        success = True
    except sqlite3.IntegrityError:
        success = False
    finally:
        conn.close()
    return success

def authenticate_user(username, password):
    conn = get_db_connection()
    c = conn.cursor()
    c.execute('''
        SELECT role, school FROM users 
        WHERE username = ? AND password = ?
    ''', (username, password))
    user = c.fetchone()
    conn.close()
    
    if user:
        return {"role": user['role'], "school": user['school']}
    return None

def save_submission(name, gwid, answers_json):
    conn = get_db_connection()
    c = conn.cursor()
    c.execute('''
        INSERT INTO submissions (applicant_name, gwid, answers_json)
        VALUES (?, ?, ?)
    ''', (name, gwid, answers_json))
    conn.commit()
    conn.close()

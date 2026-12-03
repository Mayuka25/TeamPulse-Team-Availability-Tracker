
from flask import Flask, render_template, jsonify, request
import sqlite3
from datetime import datetime

app = Flask(__name__)

DATABASE = "teampulse.db"


# ---------------- DATABASE ----------------

def get_db():
    conn = sqlite3.connect(DATABASE)
    conn.row_factory = sqlite3.Row
    return conn


def initialize_database():
    conn = get_db()

    conn.execute("""
        CREATE TABLE IF NOT EXISTS members (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            name TEXT NOT NULL,
            role TEXT NOT NULL,
            department TEXT NOT NULL,
            email TEXT NOT NULL UNIQUE,
            availability INTEGER DEFAULT 1,
            created_at TEXT NOT NULL,
            updated_at TEXT NOT NULL
        )
    """)

    conn.execute("""
        CREATE TABLE IF NOT EXISTS activity (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            member_name TEXT NOT NULL,
            action TEXT NOT NULL,
            timestamp TEXT NOT NULL
        )
    """)

    count = conn.execute(
        "SELECT COUNT(*) FROM members"
    ).fetchone()[0]

    if count == 0:
        members = [
            ("Alex Morgan", "Team Lead", "Engineering", "alex@teampulse.com"),
            ("Sophia Chen", "UI/UX Designer", "Design", "sophia@teampulse.com"),
            ("Daniel Smith", "Backend Developer", "Engineering", "daniel@teampulse.com"),
            ("Olivia Brown", "Frontend Developer", "Engineering", "olivia@teampulse.com"),
            ("James Wilson", "Project Manager", "Management", "james@teampulse.com"),
            ("Emma Davis", "QA Engineer", "Testing", "emma@teampulse.com"),
            ("Noah Taylor", "Data Analyst", "Analytics", "noah@teampulse.com"),
            ("Ava Martinez", "Product Designer", "Design", "ava@teampulse.com"),
            ("Liam Anderson", "DevOps Engineer", "Engineering", "liam@teampulse.com"),
            ("Isabella Thomas", "HR Executive", "Management", "isabella@teampulse.com")
        ]

        now = datetime.now().strftime("%Y-%m-%d %H:%M:%S")

        conn.executemany("""
            INSERT INTO members
            (name, role, department, email, availability, created_at, updated_at)
            VALUES (?, ?, ?, ?, 1, ?, ?)
        """, [
            (*member, now, now) for member in members
        ])

    conn.commit()
    conn.close()


# ---------------- HELPER ----------------

def log_activity(member_name, action):
    conn = get_db()

    conn.execute("""
        INSERT INTO activity (member_name, action, timestamp)
        VALUES (?, ?, ?)
    """, (
        member_name,
        action,
        datetime.now().strftime("%Y-%m-%d %H:%M:%S")
    ))

    conn.commit()
    conn.close()


# ---------------- HOME ----------------

@app.route("/")
def home():
    return render_template("index.html")


# ---------------- GET MEMBERS ----------------

@app.route("/api/members", methods=["GET"])
def get_members():

    search = request.args.get("search", "").strip()
    department = request.args.get("department", "").strip()
    status = request.args.get("status", "").strip()

    conn = get_db()

    query = "SELECT * FROM members WHERE 1=1"
    params = []

    if search:
        query += """
            AND (name LIKE ? OR role LIKE ? OR email LIKE ?)
        """
        term = f"%{search}%"
        params.extend([term, term, term])

    if department and department != "All":
        query += " AND department = ?"
        params.append(department)

    if status == "available":
        query += " AND availability = 1"
    elif status == "unavailable":
        query += " AND availability = 0"

    query += " ORDER BY name ASC"

    members = [
        dict(row) for row in conn.execute(query, params).fetchall()
    ]

    conn.close()

    return jsonify(members)


# ---------------- ADD MEMBER ----------------

@app.route("/api/members", methods=["POST"])
def add_member():

    data = request.get_json() or {}

    name = data.get("name", "").strip()
    role = data.get("role", "").strip()
    department = data.get("department", "").strip()
    email = data.get("email", "").strip().lower()

    if not all([name, role, department, email]):
        return jsonify({
            "success": False,
            "message": "All fields are required."
        }), 400

    if "@" not in email or "." not in email:
        return jsonify({
            "success": False,
            "message": "Enter a valid email address."
        }), 400

    now = datetime.now().strftime("%Y-%m-%d %H:%M:%S")

    conn = get_db()

    try:
        cursor = conn.execute("""
            INSERT INTO members
            (name, role, department, email, availability, created_at, updated_at)
            VALUES (?, ?, ?, ?, 1, ?, ?)
        """, (name, role, department, email, now, now))

        conn.commit()
        member_id = cursor.lastrowid
        conn.close()

        log_activity(name, "Joined the team")

        return jsonify({
            "success": True,
            "id": member_id,
            "message": "Team member added successfully."
        }), 201

    except sqlite3.IntegrityError:
        conn.close()
        return jsonify({
            "success": False,
            "message": "This email is already registered."
        }), 409


# ---------------- UPDATE AVAILABILITY ----------------

@app.route("/api/members/<int:member_id>/availability", methods=["PATCH"])
def update_availability(member_id):

    data = request.get_json() or {}

    if "availability" not in data:
        return jsonify({
            "success": False,
            "message": "Availability value is required."
        }), 400

    availability = data["availability"]

    if availability not in [True, False, 0, 1]:
        return jsonify({
            "success": False,
            "message": "Invalid availability value."
        }), 400

    availability = int(availability)

    conn = get_db()

    member = conn.execute(
        "SELECT * FROM members WHERE id = ?",
        (member_id,)
    ).fetchone()

    if not member:
        conn.close()
        return jsonify({
            "success": False,
            "message": "Member not found."
        }), 404

    conn.execute("""
        UPDATE members
        SET availability = ?, updated_at = ?
        WHERE id = ?
    """, (
        availability,
        datetime.now().strftime("%Y-%m-%d %H:%M:%S"),
        member_id
    ))

    member_name = member["name"]

    conn.commit()
    conn.close()

    status_text = "Available" if availability else "Unavailable"

    log_activity(
        member_name,
        f"Changed availability to {status_text}"
    )

    return jsonify({
        "success": True,
        "availability": availability,
        "message": f"{member_name} is now {status_text}."
    })


# ---------------- EDIT MEMBER ----------------

@app.route("/api/members/<int:member_id>", methods=["PUT"])
def edit_member(member_id):

    data = request.get_json() or {}

    name = data.get("name", "").strip()
    role = data.get("role", "").strip()
    department = data.get("department", "").strip()
    email = data.get("email", "").strip().lower()

    if not all([name, role, department, email]):
        return jsonify({
            "success": False,
            "message": "All fields are required."
        }), 400

    conn = get_db()

    member = conn.execute(
        "SELECT id FROM members WHERE id = ?",
        (member_id,)
    ).fetchone()

    if not member:
        conn.close()
        return jsonify({
            "success": False,
            "message": "Member not found."
        }), 404

    try:
        conn.execute("""
            UPDATE members
            SET name = ?, role = ?, department = ?, email = ?,
                updated_at = ?
            WHERE id = ?
        """, (
            name,
            role,
            department,
            email,
            datetime.now().strftime("%Y-%m-%d %H:%M:%S"),
            member_id
        ))

        conn.commit()
        conn.close()

        log_activity(name, "Profile updated")

        return jsonify({
            "success": True,
            "message": "Member updated successfully."
        })

    except sqlite3.IntegrityError:
        conn.close()
        return jsonify({
            "success": False,
            "message": "Email already belongs to another member."
        }), 409


# ---------------- DELETE MEMBER ----------------

@app.route("/api/members/<int:member_id>", methods=["DELETE"])
def delete_member(member_id):

    conn = get_db()

    member = conn.execute(
        "SELECT name FROM members WHERE id = ?",
        (member_id,)
    ).fetchone()

    if not member:
        conn.close()
        return jsonify({
            "success": False,
            "message": "Member not found."
        }), 404

    name = member["name"]

    conn.execute(
        "DELETE FROM members WHERE id = ?",
        (member_id,)
    )

    conn.commit()
    conn.close()

    log_activity(name, "Removed from the team")

    return jsonify({
        "success": True,
        "message": "Member deleted successfully."
    })


# ---------------- STATISTICS ----------------

@app.route("/api/stats", methods=["GET"])
def get_stats():

    conn = get_db()

    total = conn.execute(
        "SELECT COUNT(*) FROM members"
    ).fetchone()[0]

    available = conn.execute(
        "SELECT COUNT(*) FROM members WHERE availability = 1"
    ).fetchone()[0]

    unavailable = conn.execute(
        "SELECT COUNT(*) FROM members WHERE availability = 0"
    ).fetchone()[0]

    departments = conn.execute(
        "SELECT COUNT(DISTINCT department) FROM members"
    ).fetchone()[0]

    conn.close()

    return jsonify({
        "total": total,
        "available": available,
        "unavailable": unavailable,
        "departments": departments
    })


# ---------------- RECENT ACTIVITY ----------------

@app.route("/api/activity", methods=["GET"])
def get_activity():

    conn = get_db()

    rows = conn.execute("""
        SELECT * FROM activity
        ORDER BY id DESC
        LIMIT 10
    """).fetchall()

    activity = [dict(row) for row in rows]

    conn.close()

    return jsonify(activity)


# ---------------- RUN APPLICATION ----------------

if __name__ == "__main__":
    initialize_database()
    app.run(debug=True)

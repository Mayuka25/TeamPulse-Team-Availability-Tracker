# 🚀 TeamPulse – Team Availability Tracker

TeamPulse is a full-stack web application developed as part of the **VirtualWorks Full Stack Development Internship – Task 5**.

It helps teams manage member information, monitor availability, and track recent activities through an interactive dashboard.

## 🎥 Project Demo

[▶ Watch TeamPulse Demo on YouTube](https://youtu.be/X8St7oP3-Ns)

## ✨ Features

- **Interactive Dashboard:** Displays total team members, available members, unavailable members, and department statistics.
- **Availability Management:** Toggle team members between Available and Unavailable.
- **Database Synchronization:** Automatically saves availability changes to the SQLite database.
- **Team Management:** Add, edit, and delete team members.
- **Search Functionality:** Find team members quickly by name.
- **Smart Filters:** Filter members by department and availability status.
- **Activity Log:** Track recent team updates and availability changes.
- **Responsive Design:** Accessible across desktop, tablet, and mobile screens.
- **Dynamic Statistics:** Dashboard updates automatically when team information changes.

## 🛠️ Technologies Used

| Technology | Purpose |
|---|---|
| Python | Backend programming |
| Flask | Web framework and API development |
| HTML5 | Web page structure |
| CSS3 | Styling and responsive design |
| JavaScript | Dynamic frontend interactions |
| SQLite | Database management |

## 📂 Project Structure

```text
TeamPulse/
│
├── app.py
├── requirements.txt
├── .gitignore
│
├── templates/
│   └── index.html
│
└── static/
    ├── css/
    │   └── style.css
    │
    └── js/
        └── script.js
```

## ⚙️ Installation and Setup

### 1. Clone the repository

```bash
git clone https://github.com/Mayuka25/TeamPulse-Team-Availability-Tracker.git
```

### 2. Navigate to the project folder

```bash
cd TeamPulse-Team-Availability-Tracker
```

### 3. Install dependencies

```bash
pip install -r requirements.txt
```

### 4. Run the application

```bash
python app.py
```

### 5. Open in your browser

```text
http://127.0.0.1:5000
```

The SQLite database is automatically initialized when the application starts.

## 🔄 How It Works

1. The Flask backend retrieves team member information from the SQLite database.
2. JavaScript fetches and displays the data on the dashboard.
3. Users can update a member's availability using the toggle switch.
4. The frontend sends a PATCH request to the Flask API.
5. The backend updates the Boolean availability value in SQLite.
6. The dashboard refreshes to display the updated information.

## 🔌 API Endpoints

| Method | Endpoint | Description |
|---|---|---|
| GET | `/api/members` | Retrieve and filter team members |
| POST | `/api/members` | Add a new team member |
| PATCH | `/api/members/<id>/availability` | Update availability |
| PUT | `/api/members/<id>` | Edit member details |
| DELETE | `/api/members/<id>` | Delete a team member |
| GET | `/api/stats` | Retrieve dashboard statistics |
| GET | `/api/activity` | Retrieve recent activities |

## 🎯 Project Objective

The main objective of TeamPulse is to demonstrate full-stack development concepts, REST API integration, database operations, and frontend-backend synchronization through a practical team management application.

## 👩‍💻 Developer

**Mayuka M**

Developed as part of the **VirtualWorks Full Stack Development Internship**.

---

⭐ If you find this project useful, consider giving the repository a star!

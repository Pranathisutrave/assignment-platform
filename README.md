A lightweight full‑stack prototype of an Intelligent Assignment Evaluation Platform.
Students can submit text or PDF assignments and receive instant AI‑generated feedback, score
and plagiarism risk. Instructors create assignments and review submissions.
flow diagram:
assignment-platform/
├── .gitignore
├── backend/
│   ├── .env
│   ├── package.json
│   ├── server.js          ← Express server with AI helpers
│   └── uploads/           ← temporary file storage (ignored)
└── frontend/
    ├── index.html         ← landing page
    ├── student.html       ← student dashboard
    ├── instructor.html    ← instructor dashboard
    ├── css/
    │   └── style.css.txt  ← styling
    └── js/
        ├── student.js.txt     ← client logic for students
        └── instructor.js.txt  ← client logic for instructors

a simple E-R Diagram:
+--------+       +-------------+        +--------------+
| User   |1     *| Assignment  |1      *| Submission   |
+--------+       +-------------+        +--------------+
| id     |       | id          |        | id           |
| name   |       | title       |        | assignmentId |
| role   |       | description |        | userId       |
| ...    |       | dueDate     |        | content/text |
+--------+       +-------------+        | filePath     |
                                          | score        |
                                          | feedback     |
                                          | plagiarism   |
                                          +--------------+

Static HTML/CSS/vanilla JS that calls the backend API.

index.html – chooses between dashboards.
student.html – student view: submit assignments, view past submissions with stats.
instructor.html – instructor view: create assignments, filter and inspect submissions.

in this project i used simple use case by using a single name of teacher and student we can add more.It's just a sample.
vercel link---https://assignment-platform11-lxlf2tx1d-sutrave-pranathis-projects.vercel.app/

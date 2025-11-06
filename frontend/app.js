// Login/Register
async function login(event){
    event.preventDefault();
    const username = document.getElementById('username').value;
    const password = document.getElementById('password').value;

    const res = await fetch('/auth/login', {
        method:'POST',
        headers:{'Content-Type':'application/json'},
        body:JSON.stringify({ username, password })
    });
    const data = await res.json();
    if(data.success){ localStorage.setItem('username', username); window.location.href='dashboard.html'; }
    else alert(data.message);
}

async function register(event){
    event.preventDefault();
    const username = document.getElementById('reg-username').value;
    const password = document.getElementById('reg-password').value;

    const res = await fetch('/auth/register', {
        method:'POST',
        headers:{'Content-Type':'application/json'},
        body:JSON.stringify({ username, password })
    });
    const data = await res.json();
    if(data.success){ alert('Registered successfully!'); }
    else alert(data.message);
}

// Upload notes
async function uploadNoteFile(event){
    event.preventDefault();
    const username = localStorage.getItem('username');
    const fileInput = document.getElementById('note-file');
    const file = fileInput.files[0];
    const formData = new FormData();
    formData.append('note', file);
    formData.append('username', username);

    const res = await fetch('/notes/upload', { method:'POST', body: formData });
    const data = await res.json();
    if(data.success){ alert('File uploaded!'); window.location.reload(); }
}

// Summarize notes
async function summarizeNoteAI(event){
    event.preventDefault();
    const fileInput = document.getElementById('summarize-file');
    const file = fileInput.files[0];
    const text = await file.text(); // Simplified, for demo
    const res = await fetch('/ai/summarize', {
        method:'POST',
        headers:{'Content-Type':'application/json'},
        body: JSON.stringify({ text })
    });
    const data = await res.json();
    document.getElementById('summary-output').innerText = data.summary;
}

// Generate Quiz
async function generateQuizAI(event){
    event.preventDefault();
    const fileInput = document.getElementById('quiz-file');
    const file = fileInput.files[0];
    const text = await file.text();
    const res = await fetch('/ai/quiz', {
        method:'POST',
        headers:{'Content-Type':'application/json'},
        body: JSON.stringify({ text })
    });
    const data = await res.json();
    document.getElementById('quiz-output').innerText = data.quiz;
}

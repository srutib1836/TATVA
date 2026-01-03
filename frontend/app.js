// Base URL for your API
const API_BASE_URL = 'http://localhost:3000/api';

// --- LEADERBOARD FUNCTIONS ---

async function switchLeaderboard(eventSlug, btn) {
    // 1. Update UI Tabs
    document.querySelectorAll('.tab-btn').forEach(b => b.classList.remove('active'));
    btn.classList.add('active');

    // 2. Fetch Data from Real Backend
    const leaderboardContainer = document.getElementById('leaderboard-content');
    leaderboardContainer.innerHTML = '<p style="text-align:center;">Loading scores...</p>';

    try {
        const response = await fetch(`${API_BASE_URL}/leaderboard/${eventSlug}`);
        const result = await response.json();

        if (result.success) {
            renderLeaderboard(result.data);
        } else {
            leaderboardContainer.innerHTML = '<p>No data available yet.</p>';
        }
    } catch (error) {
        console.error('Error fetching leaderboard:', error);
        leaderboardContainer.innerHTML = '<p>Error connecting to server.</p>';
    }
}

function renderLeaderboard(data) {
    if (!data || data.length === 0) {
        document.getElementById('leaderboard-content').innerHTML = '<p style="text-align:center; padding:2rem;">No teams on the leaderboard yet. Be the first!</p>';
        return;
    }

    const html = `
        <table class="leaderboard-table">
            <thead>
                <tr>
                    <th>Rank</th>
                    <th>Team Name</th>
                    <th>College</th>
                    <th>Total Score</th>
                </tr>
            </thead>
            <tbody>
                ${data.map(team => `
                    <tr>
                        <td>
                            <span class="rank-badge rank-${team.rank <= 3 ? team.rank : 'other'}">
                                ${team.rank}
                            </span>
                        </td>
                        <td><strong>${team.team_name}</strong></td>
                        <td>${team.college_name}</td>
                        <td><span class="score-highlight">${team.total_score}</span></td>
                    </tr>
                `).join('')}
            </tbody>
        </table>
    `;
    document.getElementById('leaderboard-content').innerHTML = html;
}

// --- REGISTRATION FUNCTIONS ---

function generateParticipantFields() {
    const size = parseInt(document.getElementById('teamSize').value);
    const container = document.getElementById('participantsContainer');
    
    if (!size) {
        container.style.display = 'none';
        return;
    }

    container.style.display = 'block';
    let html = '<h3 style="color: #3E2723; margin-bottom: 1.5rem;">Team Members</h3>';
    
    for (let i = 1; i <= size; i++) {
        html += `
            <div class="participant-entry">
                <h4 style="color: #3E2723; margin-bottom: 1rem;">Member ${i}${i === 1 ? ' (Leader)' : ''}</h4>
                <div class="form-group">
                    <label>Full Name *</label>
                    <input type="text" class="p-name" required placeholder="Enter full name">
                </div>
                <div class="form-group">
                    <label>Email *</label>
                    <input type="email" class="p-email" required placeholder="Enter email">
                </div>
            </div>
        `;
    }
    
    container.innerHTML = html;

    // Auto-fill leader details
    const leaderName = document.getElementById('leaderName').value;
    const leaderEmail = document.getElementById('leaderEmail').value;
    
    const nameInputs = document.getElementsByClassName('p-name');
    const emailInputs = document.getElementsByClassName('p-email');
    
    if(leaderName && nameInputs[0]) nameInputs[0].value = leaderName;
    if(leaderEmail && emailInputs[0]) emailInputs[0].value = leaderEmail;
}

// Handle Form Submission
document.getElementById('registrationForm').addEventListener('submit', async function(e) {
    e.preventDefault();

    // 1. Gather Data
    const submitBtn = this.querySelector('button[type="submit"]');
    const originalBtnText = submitBtn.innerText;
    submitBtn.innerText = 'Registering...';
    submitBtn.disabled = true;

    const participants = [];
    const nameInputs = document.getElementsByClassName('p-name');
    const emailInputs = document.getElementsByClassName('p-email');

    for(let i=0; i < nameInputs.length; i++) {
        participants.push({
            name: nameInputs[i].value,
            email: emailInputs[i].value,
            isLeader: i === 0
        });
    }

    const payload = {
        eventSlug: document.getElementById('eventSelect').value,
        teamName: document.getElementById('teamName').value,
        collegeName: document.getElementById('collegeName').value,
        leaderName: document.getElementById('leaderName').value,
        leaderEmail: document.getElementById('leaderEmail').value,
        leaderPhone: document.getElementById('leaderPhone').value,
        participants: participants
    };

    // 2. Send to Backend
    try {
        const response = await fetch(`${API_BASE_URL}/register`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(payload)
        });

        const result = await response.json();

        if (result.success) {
            document.getElementById('registrationCode').textContent = result.data.registrationCode;
            document.getElementById('successModal').classList.add('active');
            document.getElementById('registrationForm').reset();
            document.getElementById('participantsContainer').style.display = 'none';
        } else {
            alert('Registration Failed: ' + (result.error || 'Unknown error'));
        }
    } catch (error) {
        console.error(error);
        alert('Server Error: Could not connect to backend.');
    } finally {
        submitBtn.innerText = originalBtnText;
        submitBtn.disabled = false;
    }
});

// --- HELPER FUNCTIONS ---

function openRegistration(eventSlug) {
    document.getElementById('eventSelect').value = eventSlug;
    scrollToSection('register');
}

function closeModal() {
    document.getElementById('successModal').classList.remove('active');
    // Refresh leaderboard to show new team (rank 999)
    const currentEvent = document.querySelector('.tab-btn.active').innerText === 'Anveshana' ? 'anveshana' : 'modern-monk';
    switchLeaderboard(currentEvent, document.querySelector('.tab-btn.active'));
    scrollToSection('leaderboard');
}

function scrollToSection(id) {
    document.getElementById(id).scrollIntoView({ behavior: 'smooth' });
}

// Initialize
// Load initial leaderboard for Modern Monk
const initialBtn = document.querySelector('.tab-btn');
switchLeaderboard('modern-monk', initialBtn);
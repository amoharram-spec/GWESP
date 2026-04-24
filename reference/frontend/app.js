document.addEventListener('DOMContentLoaded', () => {
    // Nav Navigation
    const btnApplicant = document.getElementById('nav-applicant');
    const btnAdmin = document.getElementById('nav-admin');
    const viewApplicant = document.getElementById('view-applicant');
    const viewAdmin = document.getElementById('view-admin');

    btnApplicant.addEventListener('click', () => {
        btnApplicant.classList.add('active');
        btnAdmin.classList.remove('active');
        viewApplicant.classList.add('active');
        viewApplicant.classList.remove('hidden');
        viewAdmin.classList.add('hidden');
        viewAdmin.classList.remove('active');
        loadApplicantForm();
    });

    btnAdmin.addEventListener('click', () => {
        btnAdmin.classList.add('active');
        btnApplicant.classList.remove('active');
        viewAdmin.classList.add('active');
        viewAdmin.classList.remove('hidden');
        viewApplicant.classList.add('hidden');
        viewApplicant.classList.remove('active');
        loadAdminQuestions();
    });

    // --- ADMIN DASHBOARD ---
    async function loadAdminQuestions() {
        const response = await fetch('/api/questions');
        const data = await response.json();
        const container = document.getElementById('admin-questions-list');
        container.innerHTML = '';
        
        data.questions.forEach(q => {
            const el = document.createElement('div');
            el.className = 'admin-question-card';
            let limitStr = q.word_count_limit ? ` (Max: ${q.word_count_limit} words)` : '';
            el.innerHTML = `
                <div>
                    <h4>${escapeHTML(q.question_text)}</h4>
                    <span>Type: ${q.field_type}</span> ${q.word_count_limit ? `<span>Words: ${q.word_count_limit}</span>` : ''}
                </div>
                <button class="btn-danger" onclick="deleteQuestion(${q.id})">Delete</button>
            `;
            container.appendChild(el);
        });
    }

    document.getElementById('add-question-form').addEventListener('submit', async (e) => {
        e.preventDefault();
        const text = document.getElementById('new_q_text').value;
        const type = document.getElementById('new_q_type').value;
        const words = document.getElementById('new_q_words').value;

        await fetch('/api/questions', {
            method: 'POST',
            headers: {'Content-Type': 'application/json'},
            body: JSON.stringify({
                question_text: text,
                field_type: type,
                word_count_limit: words ? parseInt(words) : null,
                is_required: true,
                options: null
            })
        });
        
        document.getElementById('new_q_text').value = '';
        document.getElementById('new_q_words').value = '';
        loadAdminQuestions();
    });

    window.deleteQuestion = async (id) => {
        if(confirm("Are you sure you want to delete this question?")) {
            await fetch(`/api/questions/${id}`, { method: 'DELETE' });
            loadAdminQuestions();
        }
    };

    // --- APPLICANT DYNAMIC FORM ---
    async function loadApplicantForm() {
        const response = await fetch('/api/questions');
        const data = await response.json();
        const container = document.getElementById('form-fields-container');
        container.innerHTML = '';

        data.questions.forEach(q => {
            const formObj = document.createElement('div');
            formObj.className = 'form-group';
            
            const label = document.createElement('label');
            label.innerText = q.question_text + (q.is_required ? ' *' : '');
            label.htmlFor = 'field_' + q.id;
            formObj.appendChild(label);

            let input;
            if (q.field_type === 'textarea') {
                input = document.createElement('textarea');
                input.id = 'field_' + q.id;
                input.name = q.question_text;
                if (q.is_required) input.required = true;
                
                formObj.appendChild(input);

                if (q.word_count_limit) {
                    const counter = document.createElement('div');
                    counter.className = 'word-count-indicator';
                    counter.innerText = `0 / ${q.word_count_limit} words`;
                    formObj.appendChild(counter);

                    input.addEventListener('input', () => {
                        const words = input.value.trim() ? input.value.trim().split(/\s+/).length : 0;
                        counter.innerText = `${words} / ${q.word_count_limit} words`;
                        if (words > q.word_count_limit) {
                            counter.classList.add('limit-reached');
                            input.setCustomValidity(`Please limit your response to ${q.word_count_limit} words.`);
                        } else {
                            counter.classList.remove('limit-reached');
                            input.setCustomValidity('');
                        }
                    });
                }

            } else {
                input = document.createElement('input');
                input.type = 'text';
                input.id = 'field_' + q.id;
                input.name = q.question_text;
                if (q.is_required) input.required = true;
                formObj.appendChild(input);
            }

            container.appendChild(formObj);
        });
    }

    document.getElementById('dynamic-applicant-form').addEventListener('submit', async (e) => {
        e.preventDefault();
        
        const formData = new FormData(e.target);
        const submitData = {};
        formData.forEach((value, key) => {
            submitData[key] = value;
        });

        try {
            const response = await fetch('/api/submit', {
                method: 'POST',
                headers: {'Content-Type': 'application/json'},
                body: JSON.stringify(submitData)
            });

            const result = await response.json();
            const msgEl = document.getElementById('submit-message');
            msgEl.textContent = result.message;
            msgEl.className = 'submit-success';
            e.target.reset(); // reset form
        } catch (error) {
            const msgEl = document.getElementById('submit-message');
            msgEl.textContent = "Error submitting application. Please try again.";
            msgEl.className = 'submit-error';
        }
    });

    // Helpers
    function escapeHTML(str) {
        let div = document.createElement('div');
        div.innerText = str;
        return div.innerHTML;
    }

    // Initialize View
    loadApplicantForm();
});

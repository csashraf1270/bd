// এডমিন লগইন জাভাস্ক্রিপ্ট
document.addEventListener('DOMContentLoaded', function () {
    checkExistingSession();

    const loginForm = document.getElementById('adminLoginForm');
    if (loginForm) {
        loginForm.addEventListener('submit', handleLogin);
    }
});

// পাসওয়ার্ড দেখান/লুকান
function togglePasswordVisibility() {
    const passwordInput = document.getElementById('password');
    const toggleIcon = document.querySelector('.toggle-password');

    if (passwordInput.type === 'password') {
        passwordInput.type = 'text';
        toggleIcon.classList.remove('fa-eye');
        toggleIcon.classList.add('fa-eye-slash');
    } else {
        passwordInput.type = 'password';
        toggleIcon.classList.remove('fa-eye-slash');
        toggleIcon.classList.add('fa-eye');
    }
}

// লগইন হ্যান্ডলার
async function handleLogin(e) {
    e.preventDefault();

    const email = document.getElementById('email').value.trim();
    const password = document.getElementById('password').value;
    const remember = document.querySelector('input[name="remember"]')?.checked || false;

    if (!email || !password) {
        showError('ইমেইল/ইউজারনেম এবং পাসওয়ার্ড দিন');
        return;
    }

    const loginButton = document.getElementById('loginButton');
    const btnText = loginButton.querySelector('.btn-text');
    const btnLoader = loginButton.querySelector('.btn-loader');

    loginButton.disabled = true;
    btnText.style.display = 'none';
    btnLoader.style.display = 'inline-block';

    try {
        console.log('Logging in with:', email, password);

        const { data: admins, error } = await window.supabaseClient
            .from('admins')
            .select('*')
            .or(`email.eq.${email},username.eq.${email}`);

        if (error) throw error;

        console.log('Found admins:', admins);

        if (!admins || admins.length === 0) {
            showError('ভুল ইউজারনেম/ইমেইল অথবা পাসওয়ার্ড');
            return;
        }

        const admin = admins[0];
        console.log('Admin data:', admin);

        // সিম্পল পাসওয়ার্ড চেক
        if (password !== admin.password_hash) {
            showError('ভুল ইউজারনেম/ইমেইল অথবা পাসওয়ার্ড');
            return;
        }

        // সেশন স্টোর করুন
        const sessionData = {
            id: admin.id,
            username: admin.username,
            email: admin.email,
            role: admin.role,
            loggedInAt: new Date().toISOString()
        };

        if (remember) {
            localStorage.setItem('adminSession', JSON.stringify(sessionData));
        } else {
            sessionStorage.setItem('adminSession', JSON.stringify(sessionData));
        }

        showSuccess('লগইন সফল হয়েছে! রিডাইরেক্ট হচ্ছে...');

        setTimeout(() => {
            window.location.href = 'admin-panel.html';
        }, 1500);

    } catch (error) {
        console.error('Login error:', error);
        showError('লগইন করতে সমস্যা হয়েছে। আবার চেষ্টা করুন।');
    } finally {
        loginButton.disabled = false;
        btnText.style.display = 'inline-block';
        btnLoader.style.display = 'none';
    }
}

// এরর মেসেজ
function showError(message) {
    const errorDiv = document.getElementById('loginError');
    if (!errorDiv) return;

    const errorSpan = errorDiv.querySelector('span');
    errorDiv.style.display = 'flex';
    errorDiv.className = 'error-message';
    errorDiv.style.backgroundColor = '#fff2f0';
    errorDiv.style.borderColor = '#ffccc7';
    errorDiv.style.color = '#f5222d';
    errorSpan.textContent = message;

    setTimeout(() => {
        errorDiv.style.display = 'none';
    }, 5000);
}

// সাকসেস মেসেজ
function showSuccess(message) {
    const errorDiv = document.getElementById('loginError');
    if (!errorDiv) return;

    const errorSpan = errorDiv.querySelector('span');

    errorDiv.style.display = 'flex';
    errorDiv.style.backgroundColor = '#f6ffed';
    errorDiv.style.borderColor = '#b7eb8f';
    errorDiv.style.color = '#52c41a';
    errorSpan.textContent = message;
}

// সেশন চেক
function checkExistingSession() {
    const session = localStorage.getItem('adminSession') || sessionStorage.getItem('adminSession');

    if (session) {
        try {
            const sessionData = JSON.parse(session);
            const loggedInAt = new Date(sessionData.loggedInAt);
            const now = new Date();
            const hoursDiff = (now - loggedInAt) / (1000 * 60 * 60);

            if (hoursDiff < 24) {
                window.location.href = 'admin-panel.html';
            } else {
                localStorage.removeItem('adminSession');
                sessionStorage.removeItem('adminSession');
            }
        } catch (e) {
            console.error('Session parse error:', e);
        }
    }
}

// ❌ এই ফাংশনটি আর দরকার নেই, কিন্তু রেখে দিতে পারেন
async function generateSHA256(text) {
    const encoder = new TextEncoder();
    const data = encoder.encode(text);
    const hashBuffer = await crypto.subtle.digest('SHA-256', data);
    return Array.from(new Uint8Array(hashBuffer))
        .map(b => b.toString(16).padStart(2, '0'))
        .join('');
}
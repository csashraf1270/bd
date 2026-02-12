// এডমিন প্যানেল জাভাস্ক্রিপ্ট
document.addEventListener('DOMContentLoaded', function () {
    // সেশন চেক করুন
    checkAdminSession();

    // লোড এডমিন ইনফো
    loadAdminInfo();

    // সাইডবার নেভিগেশন
    initializeNavigation();

    // ড্যাশবোর্ড ডেটা লোড করুন
    loadDashboardData();

    // গ্রাফ লোড করুন (ডিফল্ট গত ৭ দিন)
    filterGraph('week');

    // নোটিফিকেশন আপডেট করুন
    updateNotifications();
});

// এডমিন সেশন চেক করুন
function checkAdminSession() {
    const session = localStorage.getItem('adminSession') || sessionStorage.getItem('adminSession');

    if (!session) {
        window.location.href = 'login.html';
        return;
    }

    try {
        const sessionData = JSON.parse(session);
        const loggedInAt = new Date(sessionData.loggedInAt);
        const now = new Date();
        const hoursDiff = (now - loggedInAt) / (1000 * 60 * 60);

        if (hoursDiff >= 24) {
            handleLogout();
        }
    } catch (e) {
        handleLogout();
    }
}

// এডমিন ইনফো লোড করুন
function loadAdminInfo() {
    const session = localStorage.getItem('adminSession') || sessionStorage.getItem('adminSession');

    if (session) {
        try {
            const sessionData = JSON.parse(session);

            // এডমিন নাম আপডেট করুন
            const adminNameElements = document.querySelectorAll('#adminName, #adminDisplayName, #welcomeAdminName');
            adminNameElements.forEach(el => {
                if (el) el.textContent = sessionData.username || 'এডমিন';
            });

            // এডমিন রোল আপডেট করুন
            const adminRoleEl = document.getElementById('adminRole');
            if (adminRoleEl) {
                const role = sessionData.role === 'super_admin' ? 'সুপার এডমিন' : 'এডমিন';
                adminRoleEl.textContent = role;
            }

            // সুপার এডমিন হলে নতুন এডমিন মেনু দেখান
            const addAdminMenu = document.getElementById('addAdminMenuItem');
            if (addAdminMenu) {
                addAdminMenu.style.display = sessionData.role === 'super_admin' ? 'block' : 'none';
            }

        } catch (e) {
            console.error('Error loading admin info:', e);
        }
    }
}

// সাইডবার টগল
function toggleSidebar() {
    const sidebar = document.getElementById('adminSidebar');
    const overlay = document.getElementById('sidebarOverlay');

    if (window.innerWidth <= 768) {
        sidebar.classList.toggle('active');
        if (overlay) overlay.classList.toggle('active');
    } else {
        sidebar.classList.toggle('collapsed');
    }
}

// নেভিগেশন ইনিশিয়ালাইজ করুন
function initializeNavigation() {
    const navLinks = document.querySelectorAll('.sidebar-nav a:not([href="#"])');

    navLinks.forEach(link => {
        link.addEventListener('click', function (e) {
            e.preventDefault();

            // সক্রিয় লিংক আপডেট করুন
            navLinks.forEach(l => l.parentElement.classList.remove('active'));
            this.parentElement.classList.add('active');

            // পৃষ্ঠার টাইটেল আপডেট করুন
            const pageTitle = document.getElementById('pageTitle');
            if (pageTitle) {
                pageTitle.textContent = this.querySelector('span').textContent;
            }

            // সেকশন দেখান
            const sectionId = this.getAttribute('href').substring(1);
            showSection(sectionId);

            // মোবাইলে লিংকে ক্লিক করলে সাইডবার ও ওভারলে বন্ধ করুন
            if (window.innerWidth <= 768) {
                const sidebar = document.getElementById('adminSidebar');
                const overlay = document.getElementById('sidebarOverlay');
                if (sidebar) sidebar.classList.remove('active');
                if (overlay) overlay.classList.remove('active');
            }
        });
    });
}

// সেকশন দেখান
function showSection(sectionId) {
    // সব সেকশন হাইড করুন
    const sections = document.querySelectorAll('.content-section');
    sections.forEach(section => {
        section.classList.remove('active');
    });

    // সাইডবার অ্যাক্টিভ স্টেট এবং টাইটেল আপডেট করুন
    const navLinks = document.querySelectorAll('.sidebar-nav a:not([href="#"])');
    navLinks.forEach(link => {
        const linkId = link.getAttribute('href').substring(1);
        if (linkId === sectionId) {
            link.parentElement.classList.add('active');
            const pageTitle = document.getElementById('pageTitle');
            if (pageTitle) {
                pageTitle.textContent = link.querySelector('span').textContent;
            }
        } else {
            link.parentElement.classList.remove('active');
        }
    });

    // সিলেক্টেড সেকশন দেখান
    let sectionElement;

    switch (sectionId) {
        case 'dashboard':
            sectionElement = document.getElementById('dashboardSection');
            loadDashboardData();
            break;
        case 'members':
            sectionElement = document.getElementById('membersSection');
            loadMembersSection();
            break;
        case 'payments':
            sectionElement = document.getElementById('paymentsSection');
            loadPaymentsSection();
            break;
        case 'reports':
            sectionElement = document.getElementById('reportsSection');
            loadReportsSection();
            break;
        case 'site-settings':
            sectionElement = document.getElementById('siteSettingsSection');
            loadSiteSettings();
            break;
        case 'export':
            sectionElement = document.getElementById('exportSection');
            break;
        case 'posts':
            sectionElement = document.getElementById('postsSection');
            loadPostsSection();
            break;
    }

    if (sectionElement) {
        sectionElement.classList.add('active');
    }
}

// ড্যাশবোর্ড ডেটা লোড করুন
async function loadDashboardData() {
    try {
        // মোট সদস্য
        const { data: members } = await window.supabaseClient
            .from('members')
            .select('*')
            .eq('is_active', true);

        const totalMembers = members?.length || 0;

        // পেমেন্ট স্ট্যাটাস চেক
        let paidCount = 0;
        let pendingCount = 0;

        if (members) {
            for (const member of members) {
                const { data: payment } = await window.supabaseClient
                    .from('payments')
                    .select('payment_date')
                    .eq('member_id', member.id)
                    .eq('status', 'approved')
                    .order('payment_date', { ascending: false })
                    .limit(1)
                    .maybeSingle();

                if (payment && isCurrentMonthPaid(payment.payment_date)) {
                    paidCount++;
                } else {
                    pendingCount++;
                }
            }
        }

        // পেন্ডিং পেমেন্ট
        const { data: pendingPayments } = await window.supabaseClient
            .from('payments')
            .select('*')
            .eq('status', 'pending');

        // UI আপডেট করুন
        const totalMembersEl = document.getElementById('totalMembers');
        const paidMembersEl = document.getElementById('paidMembers');
        const pendingMembersEl = document.getElementById('pendingMembers');
        const pendingPaymentsEl = document.getElementById('pendingPayments');

        if (totalMembersEl) totalMembersEl.textContent = totalMembers;
        if (paidMembersEl) paidMembersEl.textContent = paidCount;
        if (pendingMembersEl) pendingMembersEl.textContent = pendingCount;
        if (pendingPaymentsEl) pendingPaymentsEl.textContent = pendingPayments?.length || 0;

        // সাম্প্রতিক কার্যকলাপ লোড করুন
        await loadRecentActivitiesSimple();

        // নোটিফিকেশন আপডেট করুন
        updateNotifications();

    } catch (error) {
        console.error('Error loading dashboard data:', error);
    }
}

async function loadRecentActivitiesSimple() {
    try {
        const { data: recentPayments } = await window.supabaseClient
            .from('payments')
            .select(`
                *,
                members (name)
            `)
            .order('created_at', { ascending: false })
            .limit(5);

        const container = document.getElementById('recentActivities');
        if (!container) return;

        if (!recentPayments || recentPayments.length === 0) {
            container.innerHTML = '<p style="text-align: center; color: #666; padding: 2rem;">কোন সাম্প্রতিক কার্যকলাপ নেই</p>';
            return;
        }

        let html = '<div style="display: flex; flex-direction: column; gap: 1rem;">';
        recentPayments.forEach(payment => {
            const statusClass = payment.status === 'approved' ? 'approved' : payment.status === 'pending' ? 'pending' : 'rejected';
            const statusText = payment.status === 'approved' ? 'অনুমোদিত' : payment.status === 'pending' ? 'পেন্ডিং' : 'বাতিল';

            html += `
                <div style="display: flex; justify-content: space-between; align-items: center; padding: 1rem; background: #f9fafb; border-radius: 8px;">
                    <div>
                        <strong>${payment.members?.name || 'অজানা'}</strong>
                        <p style="margin: 0.3rem 0 0 0; color: #666; font-size: 0.9rem;">
                            ${formatCurrency(payment.amount)} - ${formatDate(payment.payment_date)}
                        </p>
                    </div>
                    <span class="status-badge ${statusClass}">${statusText}</span>
                </div>
            `;
        });
        html += '</div>';

        container.innerHTML = html;

    } catch (error) {
        console.error('Error loading recent activities:', error);
    }
}

async function fetchDashboardData() {
    try {
        // মোট সদস্য
        const { count: totalMembers } = await window.supabaseClient
            .from('members')
            .select('*', { count: 'exact', head: true })
            .eq('is_active', true);

        // আজকের পেমেন্ট
        const today = new Date().toISOString().split('T')[0];
        const { count: todayPayments } = await window.supabaseClient
            .from('payments')
            .select('*', { count: 'exact', head: true })
            .eq('payment_date', today)
            .eq('status', 'approved');

        // পেন্ডিং পেমেন্ট
        const { count: pendingPayments } = await window.supabaseClient
            .from('payments')
            .select('*', { count: 'exact', head: true })
            .eq('status', 'pending');

        // এই মাসের আয়
        const startOfMonth = new Date();
        startOfMonth.setDate(1);
        startOfMonth.setHours(0, 0, 0, 0);

        const { data: monthlyIncomeData } = await window.supabaseClient
            .from('payments')
            .select('amount')
            .gte('payment_date', startOfMonth.toISOString().split('T')[0])
            .eq('status', 'approved');

        const monthlyIncome = monthlyIncomeData?.reduce((sum, p) => sum + (p.amount || 0), 0) || 0;

        // UI আপডেট করুন
        document.getElementById('totalMembersCount').textContent = totalMembers || 0;
        document.getElementById('todayPaymentsCount').textContent = todayPayments || 0;
        document.getElementById('pendingPaymentsCount').textContent = pendingPayments || 0;
        document.getElementById('monthlyIncome').textContent = formatCurrency(monthlyIncome);

        // সাম্প্রতিক কার্যক্রম
        await loadRecentActivities();

    } catch (error) {
        console.error('Error loading dashboard data:', error);
    }
}

async function loadRecentActivities() {
    try {
        const { data: recentPayments } = await window.supabaseClient
            .from('payments')
            .select(`
                *,
                members (name)
            `)
            .order('created_at', { ascending: false })
            .limit(5);

        const activitiesList = document.getElementById('recentActivitiesList');

        if (!recentPayments || recentPayments.length === 0) {
            activitiesList.innerHTML = '<p class="text-center">কোন কার্যক্রম নেই</p>';
            return;
        }

        let html = '<ul class="activity-list">';
        recentPayments.forEach(payment => {
            const statusClass = payment.status === 'approved' ? 'status-paid' :
                payment.status === 'pending' ? 'status-pending' : 'status-rejected';
            const statusText = payment.status === 'approved' ? 'অনুমোদিত' :
                payment.status === 'pending' ? 'অপেক্ষমাণ' : 'বাতিল';

            html += `
                <li class="activity-item">
                    <div class="activity-icon ${statusClass}">
                        <i class="fas fa-money-bill-wave"></i>
                    </div>
                    <div class="activity-details">
                        <p><strong>${payment.members?.name || 'অজানা সদস্য'}</strong> ${formatCurrency(payment.amount)} পেমেন্ট করেছেন</p>
                        <small>${formatDateTime(payment.created_at)}</small>
                    </div>
                    <span class="status-badge ${statusClass}">${statusText}</span>
                </li>
            `;
        });
        html += '</ul>';

        activitiesList.innerHTML = html;

    } catch (error) {
        console.error('Error loading recent activities:', error);
    }
}

// সদস্য সেকশন লোড করুন
async function loadMembersSection() {
    await fetchAndDisplayMembers();
}

// সদস্য ডেটা লোড করুন
async function fetchAndDisplayMembers() {
    try {
        const { data: members, error } = await window.supabaseClient
            .from('members')
            .select('*')
            .eq('is_active', true)
            .order('created_at', { ascending: false });

        if (error) throw error;

        const tableBody = document.getElementById('membersTableContainer');
        if (!tableBody) return;

        if (!members || members.length === 0) {
            tableBody.innerHTML = `
                <div class="empty-state">
                    <i class="fas fa-users"></i>
                    <p>কোন সদস্য পাওয়া যায়নি</p>
                </div>
            `;
            return;
        }

        let html = '<table><thead><tr><th>ছবি</th><th>নাম</th><th>পদবী</th><th>ধরন</th><th>ফোন</th><th>যোগদান</th><th>স্ট্যাটাস</th><th>অ্যাকশন</th></tr></thead><tbody>';

        for (const member of members) {
            // সর্বশেষ পেমেন্ট স্ট্যাটাস চেক করুন
            const { data: payment } = await window.supabaseClient
                .from('payments')
                .select('payment_date, status')
                .eq('member_id', member.id)
                .eq('status', 'approved')
                .order('payment_date', { ascending: false })
                .limit(1)
                .maybeSingle();

            const isPaid = payment && isCurrentMonthPaid(payment.payment_date);
            const statusClass = isPaid ? 'approved' : 'pending';
            const statusText = isPaid ? 'পেমেন্ট সম্পূর্ণ' : 'পেমেন্ট বকেয়া';

            // ফটো লজিক
            const photoHtml = member.photo_url ?
                `<img src="${member.photo_url}" style="width: 40px; height: 40px; border-radius: 50%; object-fit: cover;">` :
                `<div style="width: 40px; height: 40px; border-radius: 50%; background: #eee; display: flex; align-items: center; justify-content: center; color: #999;"><i class="fas fa-user"></i></div>`;

            html += `
                <tr>
                    <td>${photoHtml}</td>
                    <td><strong>${escapeHtml(member.name)}</strong></td>
                    <td>${escapeHtml(member.position || 'সাধারণ সদস্য')}</td>
                    <td><span class="type-tag">${formatSubscriptionType(member.subscription_type)}</span></td>
                    <td>${escapeHtml(member.phone || 'নেই')}</td>
                    <td>${formatDate(member.join_date)}</td>
                    <td><span class="status-badge ${statusClass}">${statusText}</span></td>
                    <td>
                        <div class="action-buttons">
                            <button class="btn-sm btn-primary" onclick="editMember('${member.id}')" title="এডিট">
                                <i class="fas fa-edit"></i>
                            </button>
                            <button class="btn-sm btn-danger" onclick="deleteMember('${member.id}')" title="ডিলিট">
                                <i class="fas fa-trash"></i>
                            </button>
                        </div>
                    </td>
                </tr>
            `;
        }

        html += '</tbody></table>';
        tableBody.innerHTML = html;

    } catch (error) {
        console.error('Error fetching members:', error);
        const tableBody = document.getElementById('membersTableContainer');
        if (tableBody) {
            tableBody.innerHTML = `
                <div class="error-state">
                    <i class="fas fa-exclamation-triangle"></i>
                    <p>ডেটা লোড করতে সমস্যা হয়েছে: ${error.message}</p>
                    <button onclick="fetchAndDisplayMembers()" class="btn btn-primary">আবার চেষ্টা করুন</button>
                </div>
            `;
        }
    }
}

// পেমেন্ট সেকশন লোড করুন
async function loadPaymentsSection() {
    currentPaymentView = 'pending'; // রিসেট করুন
    updatePaymentViewUI();
    await loadPendingPayments();
}

let currentPaymentView = 'pending';

async function togglePaymentView(view) {
    currentPaymentView = view;
    updatePaymentViewUI();

    if (view === 'pending') {
        await loadPendingPayments();
    } else {
        await loadPaymentHistory();
    }
}

function updatePaymentViewUI() {
    const pendingBtn = document.getElementById('viewPendingBtn');
    const historyBtn = document.getElementById('viewHistoryBtn');
    const statusText = document.getElementById('paymentViewStatus');

    if (!pendingBtn || !historyBtn) return;

    if (currentPaymentView === 'pending') {
        pendingBtn.style.background = 'var(--primary-color)';
        pendingBtn.style.color = 'white';
        historyBtn.style.background = 'white';
        historyBtn.style.color = '#333';
        statusText.textContent = 'বর্তমানে পেন্ডিং পেমেন্ট দেখানো হচ্ছে';
    } else {
        historyBtn.style.background = 'var(--primary-color)';
        historyBtn.style.color = 'white';
        pendingBtn.style.background = 'white';
        pendingBtn.style.color = '#333';
        statusText.textContent = 'বর্তমানে পেমেন্ট হিস্ট্রি দেখানো হচ্ছে';
    }
}

async function loadPaymentHistory() {
    const container = document.getElementById('paymentsTableContainer');
    if (container) {
        container.innerHTML = `<div class="loading"><i class="fas fa-spinner fa-spin"></i><p>হিস্ট্রি লোড হচ্ছে...</p></div>`;
    }

    try {
        const { data: payments, error } = await window.supabaseClient
            .from('payments')
            .select(`*, members (name, phone)`)
            .neq('status', 'pending')
            .order('created_at', { ascending: false })
            .limit(50);

        if (error) throw error;
        renderPayments(payments, true);

    } catch (error) {
        console.error('Error loading history:', error);
        if (container) container.innerHTML = `<div class="error-state"><p>হিস্ট্রি লোড করতে সমস্যা হয়েছে: ${error.message}</p></div>`;
    }
}

async function loadPendingPayments() {
    try {
        // পেমেন্ট ডেটা লোড করুন (সদস্যের নাম সহ)
        const { data: payments, error } = await window.supabaseClient
            .from('payments')
            .select(`
                *,
                members (
                    name,
                    phone
                )
            `)
            .eq('status', 'pending')
            .order('created_at', { ascending: false });

        if (error) throw error;
        renderPayments(payments, false);

    } catch (error) {
        console.error('Error loading pending payments:', error);
        const container = document.getElementById('paymentsTableContainer');
        if (container) {
            container.innerHTML = `
                <div class="error-state">
                    <i class="fas fa-exclamation-triangle"></i>
                    <p>লোড করতে সমস্যা হয়েছে</p>
                    <button onclick="loadPendingPayments()" class="btn btn-primary">আবার চেষ্টা করুন</button>
                </div>
            `;
        }
    }
}

function renderPayments(payments, isHistory) {
    const container = document.getElementById('paymentsTableContainer');
    if (!container) return;

    if (!payments || payments.length === 0) {
        container.innerHTML = `
            <div class="empty-state">
                <i class="fas fa-inbox" style="font-size: 3rem; color: #ccc; margin-bottom: 1rem;"></i>
                <p>${isHistory ? 'এখনো কোন হিস্ট্রি নেই' : 'কোন পেন্ডিং পেমেন্ট নেই'}</p>
            </div>
        `;
        return;
    }

    let html = `
        <table class="data-table">
            <thead>
                <tr>
                    <th>ছবি</th>
                    <th>সদস্য</th>
                    <th>পরিমাণ</th>
                    <th>মাধ্যম</th>
                    <th>তারিখ</th>
                    <th>${isHistory ? 'স্ট্যাটাস' : 'অ্যাকশন'}</th>
                </tr>
            </thead>
            <tbody>
    `;

    payments.forEach(payment => {
        const statusClass = payment.status === 'approved' ? 'approved' : payment.status === 'pending' ? 'pending' : 'rejected';
        const statusText = payment.status === 'approved' ? 'অনুমোদিত' : payment.status === 'pending' ? 'পেন্ডিং' : 'বাতিল';

        // ছবির থাম্বনেইল লজিক
        const screenshotHtml = payment.screenshot_url ?
            `<div class="payment-thumb" onclick="viewScreenshot('${payment.screenshot_url}', event)">
                <img src="${payment.screenshot_url}" alt="Screenshot">
            </div>` :
            `<div class="no-thumb">
                <i class="fas fa-image"></i>
            </div>`;

        // বাতিল হওয়ার কারণ
        const rejectionReason = (isHistory && payment.status === 'rejected' && payment.note) ?
            `<span class="rejection-note" title="${escapeHtml(payment.note)}">কারণ: ${escapeHtml(payment.note)}</span>` : '';

        html += `
            <tr>
                <td>${screenshotHtml}</td>
                <td>
                    <strong>${escapeHtml(payment.members?.name || 'অজানা')}</strong><br>
                    <small>${escapeHtml(payment.members?.phone || '')}</small>
                </td>
                <td><strong>${formatCurrency(payment.amount)}</strong></td>
                <td>
                    <span class="method-tag">${escapeHtml(payment.payment_method || 'N/A')}</span>
                </td>
                <td>${formatDateTime(payment.created_at || payment.payment_date)}</td>
                <td>
                    ${isHistory ? `
                        <div style="display: flex; flex-direction: column; align-items: flex-start; gap: 5px;">
                            <span class="status-badge ${statusClass}">${statusText}</span>
                            ${rejectionReason}
                        </div>
                    ` : `
                        <div class="action-buttons">
                            <button class="btn-sm btn-success" onclick="approvePayment('${payment.id}')" title="অনুমোদন">
                                <i class="fas fa-check"></i>
                            </button>
                            <button class="btn-sm btn-danger" onclick="rejectPayment('${payment.id}')" title="বাতিল">
                                <i class="fas fa-times"></i>
                            </button>
                        </div>
                    `}
                </td>
            </tr>
        `;
    });

    html += '</tbody></table>';
    container.innerHTML = html;
}

// স্ক্রিনশট দেখা (ফুল-স্ক্রিন ভিউ)
function viewScreenshot(url, e) {
    // ইভেন্ট প্রিভেন্ট করা
    if (e) {
        e.preventDefault();
        e.stopPropagation();
    }

    if (!url || url === 'pending_upload' || url === 'null') {
        showNotification('এই পেমেন্টের জন্য কোনো বৈধ ছবি আপলোড করা হয়নি।', 'error');
        return;
    }

    const modal = document.getElementById('screenshotModal');
    const img = document.getElementById('screenshotPreviewImg');

    if (modal && img) {
        img.src = url;
        modal.style.display = 'flex';
        document.body.style.overflow = 'hidden'; // স্ক্রল বন্ধ করা
    }
}

function closeScreenshotModal() {
    const modal = document.getElementById('screenshotModal');
    if (modal) {
        modal.style.display = 'none';
        document.body.style.overflow = 'auto'; // স্ক্রল চালু করা
    }
}

function downloadPreviewImage() {
    const img = document.getElementById('screenshotPreviewImg');
    if (!img || !img.src) return;

    const link = document.createElement('a');
    link.href = img.src;
    link.download = 'payment-screenshot-' + Date.now() + '.jpg';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
}

// পেমেন্ট অনুমোদন করুন
async function approvePayment(paymentId) {
    try {
        const session = JSON.parse(localStorage.getItem('adminSession') || sessionStorage.getItem('adminSession'));
        if (!session) {
            showNotification('সেশন শেষ হয়ে গেছে, আবার লগইন করুন', 'error');
            return;
        }

        // পেমেন্ট স্ট্যাটাস আপডেট করুন
        const { error } = await window.supabaseClient
            .from('payments')
            .update({
                status: 'approved',
                approved_by: session.id,
                approved_at: new Date().toISOString()
            })
            .eq('id', paymentId);

        if (error) throw error;

        showNotification('পেমেন্ট সফলভাবে অনুমোদন করা হয়েছে', 'success');

        // লিস্ট রিফ্রেশ করুন
        loadPendingPayments();
        loadDashboardData();

    } catch (error) {
        console.error('Error approving payment:', error);
        showNotification('পেমেন্ট অনুমোদন করতে সমস্যা হয়েছে: ' + error.message, 'error');
    }
}

// লগআউট হ্যান্ডলার
function handleLogout() {
    if (confirm('আপনি কি লগআউট করতে চান?')) {
        localStorage.removeItem('adminSession');
        sessionStorage.removeItem('adminSession');
        window.location.href = 'login.html';
    }
}

// হেল্পার ফাংশন: তারিখ ফরম্যাট করুন
// হেল্পার ফাংশন: সাবস্ক্রিপশন টাইপ ফরম্যাট
function formatSubscriptionType(type) {
    if (!type) return 'মাসিক';
    const types = {
        'monthly': 'মাসিক',
        'weekly': 'সাপ্তাহিক',
        'yearly': 'বার্ষিক',
        'once': 'এককালীন'
    };
    return types[type] || 'মাসিক';
}

function formatDate(dateString) {
    if (!dateString) return 'N/A';
    const date = new Date(dateString);
    return date.toLocaleDateString('bn-BD', {
        day: 'numeric',
        month: 'long',
        year: 'numeric'
    });
}

// হেল্পার ফাংশন: সময় সহ তারিখ ফরম্যাট করুন
function formatDateTime(dateString) {
    if (!dateString) return 'N/A';
    const date = new Date(dateString);
    return date.toLocaleDateString('bn-BD', {
        day: 'numeric',
        month: 'long',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit'
    });
}

// হেল্পার ফাংশন: বর্তমান মাসে পেমেন্ট হয়েছে কিনা
function isCurrentMonthPaid(paymentDate) {
    if (!paymentDate) return false;
    const payment = new Date(paymentDate);
    const now = new Date();
    return payment.getMonth() === now.getMonth() &&
        payment.getFullYear() === now.getFullYear();
}

// হেল্পার ফাংশন: HTML escape
function escapeHtml(text) {
    if (!text) return '';
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
}

// হেল্পার ফাংশন: মুদ্রা ফরম্যাট
function formatCurrency(amount) {
    return new Intl.NumberFormat('bn-BD', {
        style: 'currency',
        currency: 'BDT',
        minimumFractionDigits: 0,
        maximumFractionDigits: 0
    }).format(amount || 0);
}

// নোটিফিকেশন দেখান
function showNotification(message, type = 'info') {
    const notification = document.createElement('div');
    notification.className = `notification notification-${type}`;
    notification.innerHTML = `
        <i class="fas ${type === 'success' ? 'fa-check-circle' : type === 'error' ? 'fa-exclamation-circle' : 'fa-info-circle'}"></i>
        <span>${message}</span>
    `;

    notification.style.cssText = `
        position: fixed;
        top: 20px;
        right: 20px;
        padding: 15px 25px;
        background-color: ${type === 'success' ? '#10b981' : type === 'error' ? '#ef4444' : '#3b82f6'};
        color: white;
        border-radius: 8px;
        box-shadow: 0 4px 6px rgba(0,0,0,0.1);
        z-index: 9999;
        display: flex;
        align-items: center;
        gap: 10px;
        animation: slideIn 0.3s ease;
    `;

    document.body.appendChild(notification);

    setTimeout(() => {
        notification.style.animation = 'slideOut 0.3s ease';
        setTimeout(() => {
            notification.remove();
        }, 300);
    }, 3000);
}

// প্লেসহোল্ডার ফাংশন
// সদস্য এড মোডাল দেখান
function showAddMemberModal() {
    document.getElementById('modalTitle').textContent = 'নতুন সদস্য যোগ করুন';
    document.getElementById('editMemberId').value = '';
    document.getElementById('memberForm').reset();
    document.getElementById('mJoinDate').value = new Date().toISOString().split('T')[0];
    document.getElementById('mSubscriptionType').value = 'monthly';
    document.getElementById('memberModal').style.display = 'block';
}

// মোডাল বন্ধ করুন
function closeMemberModal() {
    document.getElementById('memberModal').style.display = 'none';
}

// সদস্য এডিট
async function editMember(id) {
    try {
        const { data: member, error } = await window.supabaseClient
            .from('members')
            .select('*')
            .eq('id', id)
            .single();

        if (error) throw error;

        document.getElementById('modalTitle').textContent = 'সদস্য তথ্য সম্পাদনা';
        document.getElementById('editMemberId').value = member.id;
        document.getElementById('mName').value = member.name;
        document.getElementById('mPosition').value = member.position || '';
        document.getElementById('mPhone').value = member.phone || '';
        document.getElementById('mEmail').value = member.email || '';
        document.getElementById('mJoinDate').value = member.join_date || '';
        document.getElementById('mSubscriptionType').value = member.subscription_type || 'monthly';

        document.getElementById('memberModal').style.display = 'block';

    } catch (error) {
        console.error('Error loading member for edit:', error);
        showNotification('সদস্য তথ্য লোড করতে সমস্যা হয়েছে', 'error');
    }
}

// সদস্য সেভ করুন (নতুন বা এডিট)
async function saveMember(event) {
    event.preventDefault();

    const id = document.getElementById('editMemberId').value;
    const name = document.getElementById('mName').value;
    const position = document.getElementById('mPosition').value;
    const phone = document.getElementById('mPhone').value;
    const email = document.getElementById('mEmail').value;
    const joinDate = document.getElementById('mJoinDate').value;
    const subscriptionType = document.getElementById('mSubscriptionType').value;
    const photoFile = document.getElementById('mPhoto').files[0];

    try {
        let photo_url = null;

        // যদি এডিট মোড হয় এবং নতুন ছবি না দেয়, তবে আগের ছবিটা রাখতে হবে
        if (id) {
            const { data: member } = await window.supabaseClient.from('members').select('photo_url').eq('id', id).single();
            photo_url = member?.photo_url;
        }

        // ছবি আপলোড করুন যদি ফাইল সিলেক্ট থাকে
        if (photoFile) {
            const fileName = `member_${Date.now()}_${photoFile.name.replace(/\s+/g, '_')}`;
            const { data: uploadData, error: uploadError } = await window.supabaseClient.storage
                .from('payment-screenshots') // সহজ করার জন্য একই বাকেট ব্যবহার করছি
                .upload(fileName, photoFile);

            if (uploadError) throw uploadError;

            const { data: urlData } = window.supabaseClient.storage
                .from('payment-screenshots')
                .getPublicUrl(fileName);
            photo_url = urlData.publicUrl;
        }

        const memberData = {
            name,
            position,
            phone,
            email,
            join_date: joinDate,
            subscription_type: subscriptionType,
            photo_url
        };

        let result;
        if (id) {
            // আপডেট
            result = await window.supabaseClient
                .from('members')
                .update(memberData)
                .eq('id', id);
        } else {
            // নতুন যোগ
            result = await window.supabaseClient
                .from('members')
                .insert([memberData]);
        }

        if (result.error) throw result.error;

        showNotification(id ? 'সদস্য তথ্য আপডেট করা হয়েছে' : 'নতুন সদস্য যোগ করা হয়েছে', 'success');
        closeMemberModal();
        fetchAndDisplayMembers();
        loadDashboardData();

    } catch (error) {
        console.error('Error saving member:', error);
        showNotification('সদস্য সংরক্ষণ করতে সমস্যা হয়েছে: ' + error.message, 'error');
    }
}

function searchMembers() {
    console.log('সদস্য খোঁজা হচ্ছে...');
}

function filterMembers() {
    console.log('সদস্য ফিল্টার করা হচ্ছে...');
}

function bulkDeleteMembers() {
    alert('বাল্ক ডিলিট ফিচার তৈরি করা হচ্ছে...');
}

function toggleSelectAll(checkbox) {
    const checkboxes = document.querySelectorAll('.member-select');
    checkboxes.forEach(cb => cb.checked = checkbox.checked);
}

// This editMember function is a duplicate and should be removed or renamed if it's for a different purpose.
// Assuming the user intended to replace the previous editMember, this one is likely a leftover.
// For now, I will keep it as per the instruction to only replace the specified functions.
// However, the instruction provided a new editMember, so this one should be removed.
// The instruction implies replacing the existing editMember, not adding a new one.
// The instruction's `editMember` is the one above. This one below is a placeholder.
// I will remove this placeholder `editMember` function.
/*
function editMember(id) {
    alert(`সদস্য #${id} এডিট ফর্ম তৈরি করা হচ্ছে...`);
}
*/

function viewMember(id) {
    alert(`সদস্য #${id} এর বিস্তারিত তথ্য দেখানো হবে...`);
}

async function deleteMember(id) {
    if (confirm('আপনি কি এই সদস্যকে ডিলিট করতে চান?')) {
        try {
            const { error } = await window.supabaseClient
                .from('members')
                .update({ is_active: false })
                .eq('id', id);

            if (error) throw error;

            showNotification('সদস্য ডিলিট করা হয়েছে', 'success');
            await fetchAndDisplayMembers();

        } catch (error) {
            console.error('Error deleting member:', error);
            showNotification('সদস্য ডিলিট করতে সমস্যা হয়েছে', 'error');
        }
    }
}

function refreshPayments() {
    loadPendingPayments();
    showNotification('পেমেন্ট লিস্ট রিফ্রেশ করা হয়েছে', 'success');
}


// পেমেন্ট বাতিল করুন
async function rejectPayment(id) {
    const reason = prompt('পেমেন্ট বাতিল করার কারণ লিখুন (ঐচ্ছিক):');
    if (reason === null) return; // Cancel বাটন ক্লিক করলে ফেরত যাবে

    try {
        const { error } = await window.supabaseClient
            .from('payments')
            .update({
                status: 'rejected',
                note: reason || 'এডমিন দ্বারা বাতিল করা হয়েছে'
            })
            .eq('id', id);

        if (error) throw error;

        showNotification('পেমেন্ট বাতিল করা হয়েছে', 'warning');
        loadPendingPayments();
        loadDashboardData();

    } catch (error) {
        console.error('Error rejecting payment:', error);
        showNotification('পেমেন্ট বাতিল করতে সমস্যা হয়েছে', 'error');
    }
}

// রিপোর্ট ভেরিয়েবল
let reportLimit = 20;

// রিপোর্ট সেকশন লোড করুন
async function loadReportsSection() {
    reportLimit = 20; // প্রতিবার রেসেট হবে
    try {
        // ১. মোট আয় (Approved Payments)
        const { data: payments } = await window.supabaseClient
            .from('payments')
            .select('amount')
            .eq('status', 'approved');

        const totalPaymentsIncome = payments?.reduce((sum, p) => sum + parseFloat(p.amount || 0), 0) || 0;

        // ২. ট্রানজেকশন টেবিল থেকে অন্য কোনো আয় (miscellaneous income)
        const { data: otherIncomeData } = await window.supabaseClient
            .from('transactions')
            .select('amount')
            .eq('type', 'income');

        const otherIncome = otherIncomeData?.reduce((sum, t) => sum + parseFloat(t.amount || 0), 0) || 0;

        const totalIncome = totalPaymentsIncome + otherIncome;

        // ৩. মোট ব্যয় (transactions table)
        const { data: expenses } = await window.supabaseClient
            .from('transactions')
            .select('amount')
            .eq('type', 'expense');

        const totalExpense = expenses?.reduce((sum, t) => sum + parseFloat(t.amount || 0), 0) || 0;

        const balance = totalIncome - totalExpense;

        // UI আপডেট করুন
        document.getElementById('totalIncome').textContent = formatCurrency(totalIncome);
        document.getElementById('totalExpense').textContent = formatCurrency(totalExpense);
        document.getElementById('balance').textContent = formatCurrency(balance);

        // লেনদেন টেবিল লোড করুন
        await loadTransactionsTable();

    } catch (error) {
        console.error('Error loading reports:', error);
    }
}

async function loadTransactionsTable() {
    try {
        const { data: transactions } = await window.supabaseClient
            .from('transactions')
            .select('*')
            .order('date', { ascending: false })
            .limit(reportLimit);

        const container = document.getElementById('transactionsTable');
        if (!container) return;

        if (!transactions || transactions.length === 0) {
            container.innerHTML = '<div class="empty-state"><i class="fas fa-inbox"></i><p>কোন লেনদেন নেই</p></div>';
            return;
        }

        let html = '<table><thead><tr><th>তারিখ</th><th>বিবরণ</th><th>ধরন</th><th>পরিমাণ</th></tr></thead><tbody>';

        transactions.forEach(t => {
            const typeClass = t.type === 'income' ? 'success' : 'danger';
            const typeText = t.type === 'income' ? 'আয়' : 'ব্যয়';

            html += `
                <tr>
                    <td>${formatDate(t.date)}</td>
                    <td>${escapeHtml(t.description || 'N/A')}</td>
                    <td><span class="status-badge ${typeClass}">${typeText}</span></td>
                    <td><strong>${formatCurrency(t.amount)}</strong></td>
                </tr>
            `;
        });

        html += '</tbody></table>';
        container.innerHTML = html;

    } catch (error) {
        console.error('Error loading transactions:', error);
    }
}

// আরও লেনদেন লোড করুন
async function loadMoreTransactions() {
    reportLimit += 20;
    showNotification('আরও ডেটা লোড করা হচ্ছে...', 'info');
    await loadTransactionsTable();
}

// সাইট সেটিংস সংরক্ষণ করুন
async function saveSiteSettings(event) {
    event.preventDefault();

    const saveBtn = event.target.querySelector('button[type="submit"]');
    const originalText = saveBtn.innerHTML;
    saveBtn.disabled = true;
    saveBtn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> সংরক্ষণ হচ্ছে...';

    try {
        let logoUrl = null;
        const logoInput = document.getElementById('siteLogoInput');

        // যদি নতুন লোগো সিলেক্ট করা থাকে
        if (logoInput.files && logoInput.files[0]) {
            const file = logoInput.files[0];
            const fileName = `site_logo_${Date.now()}_${Math.random().toString(36).substring(7)}`;

            // Supabase এ আপলোড (আমরা existing payment-screenshots বাকেট ব্যবহার করছি সুবিধার জন্য)
            const { data: uploadData, error: uploadError } = await window.supabaseClient.storage
                .from('payment-screenshots')
                .upload(`logos/${fileName}`, file);

            if (uploadError) throw uploadError;

            const { data: urlData } = window.supabaseClient.storage
                .from('payment-screenshots')
                .getPublicUrl(`logos/${fileName}`);

            logoUrl = urlData.publicUrl;
        } else {
            // আগের লোগো রাখা
            const saved = localStorage.getItem('siteSettings');
            if (saved) {
                const prevSettings = JSON.parse(saved);
                logoUrl = prevSettings.logoUrl;
            }
        }

        const settings = {
            siteName: document.getElementById('siteName').value,
            logoUrl: logoUrl,
            monthlyFee: document.getElementById('monthlyFee').value,
            contactEmail: document.getElementById('contactEmail').value,
            contactPhone: document.getElementById('contactPhone').value,
            bkashNumber: document.getElementById('bkashNumber').value,
            nagadNumber: document.getElementById('nagadNumber').value,
            rocketNumber: document.getElementById('rocketNumber').value
        };

        // localStorage এ সংরক্ষণ করুন
        localStorage.setItem('siteSettings', JSON.stringify(settings));

        // প্রিভিউ আপডেট করুন
        if (logoUrl) {
            const previewImg = document.getElementById('currentSiteLogo');
            if (previewImg) previewImg.src = logoUrl;
        }

        showNotification('সেটিংস এবং লোগো সফলভাবে সংরক্ষণ করা হয়েছে', 'success');

    } catch (error) {
        console.error('Settings save error:', error);
        showNotification('সেটিংস সংরক্ষণ করতে সমস্যা হয়েছে: ' + error.message, 'error');
    } finally {
        saveBtn.disabled = false;
        saveBtn.innerHTML = originalText;
    }
}

// সাইট সেটিংস লোড করুন
function loadSiteSettings() {
    const saved = localStorage.getItem('siteSettings');
    if (saved) {
        const settings = JSON.parse(saved);
        document.getElementById('siteName').value = settings.siteName || 'জন কল্যাণ সমিতি';

        // লোগো প্রিভিউ সেট করুন
        if (settings.logoUrl) {
            const previewImg = document.getElementById('currentSiteLogo');
            if (previewImg) previewImg.src = settings.logoUrl;
        }

        document.getElementById('monthlyFee').value = settings.monthlyFee || '500';
        document.getElementById('contactEmail').value = settings.contactEmail || 'info@example.com';
        document.getElementById('contactPhone').value = settings.contactPhone || '01XXX-XXXXXX';
        document.getElementById('bkashNumber').value = settings.bkashNumber || '';
        document.getElementById('nagadNumber').value = settings.nagadNumber || '';
        document.getElementById('rocketNumber').value = settings.rocketNumber || '';
    }
}

// এক্সপোর্ট সেকশন লোড করুন
function loadExportSection() {
    // এক্সপোর্ট সেকশন স্ট্যাটিক, কোন লোডিং প্রয়োজন নেই
    showNotification('এক্সপোর্ট অপশন প্রস্তুত', 'info');
}

// সদস্য এক্সপোর্ট করুন
async function exportMembers() {
    try {
        const { data: members, error } = await window.supabaseClient
            .from('members')
            .select('*')
            .eq('is_active', true);

        if (error) throw error;

        if (!members || members.length === 0) {
            showNotification('কোন সদস্য নেই এক্সপোর্ট করার জন্য', 'warning');
            return;
        }

        // CSV তৈরি করুন
        let csv = 'নাম,পদবী,ফোন,ইমেইল,যোগদান তারিখ\n';
        members.forEach(m => {
            csv += `"${m.name}","${m.position || ''}","${m.phone || ''}","${m.email || ''}","${m.join_date || ''}"\n`;
        });

        // ডাউনলোড করুন
        downloadCSV(csv, 'members.csv');
        showNotification('সদস্য ডেটা সফলভাবে এক্সপোর্ট করা হয়েছে', 'success');

    } catch (error) {
        console.error('Error exporting members:', error);
        showNotification('এক্সপোর্ট করতে সমস্যা হয়েছে', 'error');
    }
}

// === পোস্ট ম্যানেজমেন্ট ফাংশনস ===

function loadPostsSection() {
    fetchAndDisplayPosts();

    // ইমেজ প্রিভিউ লজিক
    const imageInput = document.getElementById('postImage');
    const previewContainer = document.getElementById('postImagePreview');
    const previewImg = previewContainer.querySelector('img');

    if (imageInput) {
        imageInput.onchange = function (e) {
            const file = e.target.files[0];
            if (file) {
                const reader = new FileReader();
                reader.onload = function (e) {
                    previewImg.src = e.target.result;
                    previewContainer.style.display = 'block';
                };
                reader.readAsDataURL(file);
            }
        };
    }
}

async function fetchAndDisplayPosts() {
    const container = document.getElementById('postsContainer');
    if (!container) return;

    container.innerHTML = `<div class="loading"><i class="fas fa-spinner fa-spin"></i><p>পোস্ট লোড হচ্ছে...</p></div>`;

    try {
        const { data: posts, error } = await window.supabaseClient
            .from('posts')
            .select('*')
            .order('created_at', { ascending: false });

        if (error) throw error;

        if (!posts || posts.length === 0) {
            container.innerHTML = `<div class="empty-state"><i class="fas fa-newspaper"></i><p>কোন পোস্ট পাওয়া যায়নি</p></div>`;
            return;
        }

        let html = '<div class="posts-grid" style="display: grid; grid-template-columns: repeat(auto-fill, minmax(300px, 1fr)); gap: 1.5rem;">';

        posts.forEach(post => {
            html += `
                <div class="post-card" style="background: white; border-radius: 12px; overflow: hidden; box-shadow: 0 4px 6px -1px rgba(0,0,0,0.1); border: 1px solid #eee;">
                    ${post.image_url ? `<img src="${post.image_url}" style="width: 100%; height: 180px; object-fit: cover;">` : ''}
                    <div style="padding: 1.2rem;">
                        <h4 style="margin-bottom: 0.5rem; color: #1e293b;">${escapeHtml(post.title)}</h4>
                        <p style="color: #64748b; font-size: 0.9rem; margin-bottom: 1rem; display: -webkit-box; -webkit-line-clamp: 3; -webkit-box-orient: vertical; overflow: hidden;">
                            ${escapeHtml(post.content || '')}
                        </p>
                        <div style="display: flex; justify-content: space-between; align-items: center; padding-top: 1rem; border-top: 1px solid #f1f5f9;">
                            <span style="font-size: 0.8rem; color: #94a3b8;">
                                <i class="fas fa-calendar-alt"></i> ${formatDate(post.created_at)}
                            </span>
                            <div style="display: flex; gap: 0.5rem;">
                                <button class="btn-sm btn-primary" onclick="editPost('${post.id}')"><i class="fas fa-edit"></i></button>
                                <button class="btn-sm btn-danger" onclick="deletePost('${post.id}')"><i class="fas fa-trash"></i></button>
                            </div>
                        </div>
                    </div>
                </div>
            `;
        });

        html += '</div>';
        container.innerHTML = html;

    } catch (error) {
        console.error('Error loading posts:', error);
        container.innerHTML = `<div class="error-state"><p>পোস্ট লোড করতে সমস্যা হয়েছে।</p></div>`;
    }
}

function showAddPostModal() {
    document.getElementById('postModalTitle').textContent = 'নতুন পোস্ট করুন';
    document.getElementById('editPostId').value = '';
    document.getElementById('postForm').reset();
    document.getElementById('postImagePreview').style.display = 'none';
    document.getElementById('postModal').style.display = 'block';
}

function closePostModal() {
    document.getElementById('postModal').style.display = 'none';
}

async function savePost(event) {
    event.preventDefault();

    const id = document.getElementById('editPostId').value;
    const title = document.getElementById('postTitle').value;
    const content = document.getElementById('postContent').value;
    const imageFile = document.getElementById('postImage').files[0];
    const saveBtn = document.getElementById('savePostBtn');

    saveBtn.disabled = true;
    saveBtn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> প্রসেস হচ্ছে...';

    try {
        let image_url = null;

        if (id) {
            const { data: post } = await window.supabaseClient.from('posts').select('image_url').eq('id', id).single();
            image_url = post?.image_url;
        }

        if (imageFile) {
            const fileName = `post_${Date.now()}_${imageFile.name.replace(/\s+/g, '_')}`;
            const { data: uploadData, error: uploadError } = await window.supabaseClient.storage
                .from('payment-screenshots')
                .upload(fileName, imageFile);

            if (uploadError) throw uploadError;

            const { data: urlData } = window.supabaseClient.storage
                .from('payment-screenshots')
                .getPublicUrl(fileName);

            image_url = urlData.publicUrl;
        }

        const postData = {
            title,
            content,
            image_url,
            created_at: new Date().toISOString()
        };

        let result;
        if (id) {
            result = await window.supabaseClient
                .from('posts')
                .update(postData)
                .eq('id', id);
        } else {
            result = await window.supabaseClient
                .from('posts')
                .insert([postData]);
        }

        if (result.error) throw result.error;

        showNotification(id ? 'পোস্ট আপডেট করা হয়েছে' : 'নতুন পোস্ট পাবলিশ করা হয়েছে', 'success');
        closePostModal();
        fetchAndDisplayPosts();

    } catch (error) {
        console.error('Error saving post:', error);
        showNotification('পোস্ট সেভ করতে সমস্যা হয়েছে: ' + error.message, 'error');
    } finally {
        saveBtn.disabled = false;
        saveBtn.innerHTML = id ? 'আপডেট করুন' : 'পোস্ট করুন';
    }
}

async function editPost(id) {
    try {
        const { data: post, error } = await window.supabaseClient
            .from('posts')
            .select('*')
            .eq('id', id)
            .single();

        if (error) throw error;

        document.getElementById('postModalTitle').textContent = 'পোস্ট আপডেট করুন';
        document.getElementById('editPostId').value = post.id;
        document.getElementById('postTitle').value = post.title;
        document.getElementById('postContent').value = post.content;

        if (post.image_url) {
            const previewContainer = document.getElementById('postImagePreview');
            previewContainer.querySelector('img').src = post.image_url;
            previewContainer.style.display = 'block';
        }

        document.getElementById('postModal').style.display = 'block';

    } catch (error) {
        console.error('Error loading post:', error);
        showNotification('পোস্ট লোড করতে সমস্যা হয়েছে', 'error');
    }
}

async function deletePost(id) {
    if (confirm('আপনি কি এই পোস্টটি মুছে ফেলতে চান?')) {
        try {
            const { error } = await window.supabaseClient
                .from('posts')
                .delete()
                .eq('id', id);

            if (error) throw error;

            showNotification('পোস্ট মুছে ফেলা হয়েছে', 'success');
            fetchAndDisplayPosts();

        } catch (error) {
            console.error('Error deleting post:', error);
            showNotification('পোস্ট মুছতে সমস্যা হয়েছে', 'error');
        }
    }
}

// পেমেন্ট এক্সপোর্ট করুন
async function exportPayments() {
    try {
        const { data: payments, error } = await window.supabaseClient
            .from('payments')
            .select(`
                *,
                members (name)
            `)
            .eq('status', 'approved');

        if (error) throw error;

        if (!payments || payments.length === 0) {
            showNotification('কোন পেমেন্ট নেই এক্সপোর্ট করার জন্য', 'warning');
            return;
        }

        // CSV তৈরি করুন
        let csv = 'সদস্য,পরিমাণ,তারিখ,মাধ্যম,স্ট্যাটাস\n';
        payments.forEach(p => {
            csv += `"${p.members?.name || 'N/A'}","${p.amount}","${p.payment_date}","${p.payment_method || ''}","${p.status}"\n`;
        });

        // ডাউনলোড করুন
        downloadCSV(csv, 'payments.csv');
        showNotification('পেমেন্ট ডেটা সফলভাবে এক্সপোর্ট করা হয়েছে', 'success');

    } catch (error) {
        console.error('Error exporting payments:', error);
        showNotification('এক্সপোর্ট করতে সমস্যা হয়েছে', 'error');
    }
}

// লেনদেন এক্সপোর্ট করুন
async function exportTransactions() {
    try {
        const { data: transactions, error } = await window.supabaseClient
            .from('transactions')
            .select('*');

        if (error) throw error;

        if (!transactions || transactions.length === 0) {
            showNotification('কোন লেনদেন নেই এক্সপোর্ট করার জন্য', 'warning');
            return;
        }

        // CSV তৈরি করুন
        let csv = 'তারিখ,ধরন,পরিমাণ,বিবরণ,ক্যাটাগরি\n';
        transactions.forEach(t => {
            const type = t.type === 'income' ? 'আয়' : 'ব্যয়';
            csv += `"${t.date}","${type}","${t.amount}","${t.description || ''}","${t.category || ''}"\n`;
        });

        // ডাউনলোড করুন
        downloadCSV(csv, 'transactions.csv');
        showNotification('লেনদেন ডেটা সফলভাবে এক্সপোর্ট করা হয়েছে', 'success');

    } catch (error) {
        console.error('Error exporting transactions:', error);
        showNotification('এক্সপোর্ট করতে সমস্যা হয়েছে', 'error');
    }
}

// CSV ডাউনলোড হেল্পার
function downloadCSV(csv, filename) {
    const blob = new Blob(['\uFEFF' + csv], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement('a');
    const url = URL.createObjectURL(blob);

    link.setAttribute('href', url);
    link.setAttribute('download', filename);
    link.style.visibility = 'hidden';

    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
}

// রিপোর্ট জেনারেট করুন (PDF)
function generateReport() {
    showNotification('PDF রিপোর্ট জেনারেট করা হচ্ছে...', 'info');

    // সিম্পল ভার্সন: প্রিন্ট ডায়ালগ খুলুন
    setTimeout(() => {
        window.print();
    }, 500);
}

// এক্সেল রিপোর্ট এক্সপোর্ট করুন
async function exportReportsToExcel() {
    try {
        showNotification('Excel রিপোর্ট তৈরি করা হচ্ছে...', 'info');

        // ১. অনুমোদিত পেমেন্ট লোড করুন
        const { data: payments } = await window.supabaseClient
            .from('payments')
            .select('*, members(name)')
            .eq('status', 'approved');

        // ২. অন্যান্য লেনদেন লোড করুন
        const { data: transactions } = await window.supabaseClient
            .from('transactions')
            .select('*');

        let allData = [];

        // পেমেন্ট ডেটা প্রসেস করুন
        if (payments) {
            payments.forEach(p => {
                allData.push({
                    date: p.payment_date,
                    description: `${p.members?.name || 'অজানা'} - মাসিক চাঁদা`,
                    type: 'আয়',
                    amount: p.amount
                });
            });
        }

        // অন্যান্য লেনদেন ডেটা প্রসেস করুন
        if (transactions) {
            transactions.forEach(t => {
                allData.push({
                    date: t.date || t.created_at,
                    description: t.description || 'N/A',
                    type: t.type === 'income' ? 'আয়' : 'ব্যয়',
                    amount: t.amount
                });
            });
        }

        if (allData.length === 0) {
            showNotification('এক্সপোর্ট করার জন্য কোন তথ্য নেই', 'warning');
            return;
        }

        // তারিখ অনুযায়ী সাজান (নতুনগুলো আগে)
        allData.sort((a, b) => new Date(b.date) - new Date(a.date));

        // CSV কন্টেন্ট তৈরি করুন
        let csv = 'তারিখ,বিবরণ,ধরন,পরিমাণ\n';
        allData.forEach(item => {
            const dateStr = item.date ? new Date(item.date).toLocaleDateString('bn-BD') : 'N/A';
            const description = (item.description || '').replace(/"/g, '""'); // কিউটের জন্য ডাবল কোট হ্যান্ডল করা
            csv += `"${dateStr}","${description}","${item.type}","${item.amount}"\n`;
        });

        // ডাউনলোড করুন
        downloadCSV(csv, `financial_report_${new Date().toISOString().split('T')[0]}.csv`);
        showNotification('রিপোর্ট সফলভাবে এক্সেল এ এক্সপোর্ট করা হয়েছে', 'success');

    } catch (error) {
        console.error('Error exporting report:', error);
        showNotification('এক্সেল রিপোর্ট তৈরি করতে সমস্যা হয়েছে', 'error');
    }
}


// ম্যানুয়াল লেনদেন মোডাল দেখান
function showManualTransactionModal(type) {
    const modal = document.getElementById('transactionModal');
    const title = document.getElementById('transactionModalTitle');
    const typeInput = document.getElementById('transType');
    const dateInput = document.getElementById('tDate');

    // রিসেট ও সেটআপ
    document.getElementById('transactionForm').reset();
    dateInput.value = new Date().toISOString().split('T')[0];
    typeInput.value = type;

    if (type === 'income') {
        title.innerHTML = '<i class="fas fa-plus-circle" style="color: var(--secondary-color);"></i> নতুন আয় যোগ করুন';
    } else {
        title.innerHTML = '<i class="fas fa-minus-circle" style="color: var(--danger-color);"></i> নতুন ব্যয় যোগ করুন';
    }

    modal.style.display = 'block';
}

// লেনদেন মোডাল বন্ধ করুন
function closeTransactionModal() {
    document.getElementById('transactionModal').style.display = 'none';
}

// ম্যানুয়াল লেনদেন সংরক্ষণ করুন
async function saveManualTransaction(event) {
    event.preventDefault();

    const submitBtn = document.getElementById('saveTransBtn');
    submitBtn.disabled = true;
    submitBtn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> সেভ হচ্ছে...';

    try {
        const type = document.getElementById('transType').value;
        const date = document.getElementById('tDate').value;
        const amount = document.getElementById('tAmount').value;
        const description = document.getElementById('tDescription').value;

        const { error } = await window.supabaseClient
            .from('transactions')
            .insert([{
                type: type,
                amount: parseFloat(amount),
                description: description,
                date: date
            }]);

        if (error) throw error;

        showNotification('লেনদেন সফলভাবে সংরক্ষণ করা হয়েছে', 'success');
        closeTransactionModal();

        // রিপোর্ট ও ড্যাশবোর্ড আপডেট করুন
        if (document.getElementById('dashboardSection').classList.contains('active')) {
            loadDashboardData();
        } else if (document.getElementById('reportsSection').classList.contains('active')) {
            loadReportsSection();
        }

    } catch (error) {
        console.error('Error saving transaction:', error);
        showNotification('লেনদেন সংরক্ষণ করতে সমস্যা হয়েছে: ' + error.message, 'error');
    } finally {
        submitBtn.disabled = false;
        submitBtn.innerHTML = 'সংরক্ষণ করুন';
    }
}

// নোটিফিকেশন প্যানেল টগল
function toggleNotificationPanel() {
    const panel = document.getElementById('notifPanel');
    if (panel) {
        panel.classList.toggle('active');
        if (panel.classList.contains('active')) {
            updateNotifications();
        }
    }
}

// নোটিফিকেশন আপডেট ফাংশন
async function updateNotifications() {
    try {
        const { data: pendingPayments, error } = await window.supabaseClient
            .from('payments')
            .select('*, members(name)')
            .eq('status', 'pending')
            .order('created_at', { ascending: false });

        if (error) throw error;

        const badge = document.getElementById('notifBadge');
        const headerCount = document.getElementById('notifHeaderCount');
        const notifBody = document.getElementById('notifBody');

        const count = pendingPayments?.length || 0;

        // ব্যাজ আপডেট
        if (badge) {
            if (count > 0) {
                badge.textContent = count;
                badge.style.display = 'block';
            } else {
                badge.style.display = 'none';
            }
        }

        // হেডার কাউন্ট
        if (headerCount) {
            headerCount.textContent = `${count}টি নতুন`;
        }

        // বডি কন্টেন্ট
        if (notifBody) {
            if (count === 0) {
                notifBody.innerHTML = '<div class="notif-empty">কোন নতুন নোটিফিকেশন নেই</div>';
            } else {
                let html = '';
                pendingPayments.forEach(p => {
                    const date = new Date(p.created_at).toLocaleDateString('bn-BD');
                    html += `
                        <div class="notif-item" onclick="showSection('payments'); toggleNotificationPanel()">
                            <div class="notif-img">
                                <i class="fas fa-user-clock" style="color: var(--warning-color);"></i>
                            </div>
                            <div class="notif-content">
                                <p><strong>${p.members?.name || 'অজানা সদস্য'}</strong> পেমেন্ট করেছেন</p>
                                <span>${formatCurrency(p.amount)} - ${date}</span>
                            </div>
                        </div>
                    `;
                });
                notifBody.innerHTML = html;
            }
        }

    } catch (error) {
        console.error('Error updating notifications:', error);
    }
}

// এডমিন ড্রপডাউন টগল
function toggleAdminDropdown() {
    const menu = document.getElementById('adminDropdownMenu');
    if (menu) {
        menu.classList.toggle('active');
    }
}

// ক্লিকের মাধ্যমে ড্রপডাউন এবং নোটিফিকেশন বন্ধ করা
window.addEventListener('click', function (e) {
    // এডমিন ড্রপডাউন বন্ধ করুন
    const adminDropdown = document.getElementById('adminDropdownWrapper');
    const adminMenu = document.getElementById('adminDropdownMenu');
    if (adminDropdown && !adminDropdown.contains(e.target)) {
        adminMenu.classList.remove('active');
    }

    // নোটিফিকেশন প্যানেল বন্ধ করুন
    const notifPanel = document.getElementById('notifPanel');
    const notifBtn = document.getElementById('notificationBtn');
    if (notifPanel && notifPanel.classList.contains('active')) {
        if (!notifPanel.contains(e.target) && !notifBtn.contains(e.target)) {
            notifPanel.classList.remove('active');
        }
    }
});

// পাসওয়ার্ড পরিবর্তন মোডাল
function showChangePasswordModal() {
    document.getElementById('changePasswordForm').reset();
    document.getElementById('changePasswordModal').style.display = 'block';
    document.getElementById('adminDropdownMenu').classList.remove('active');
}

function closeChangePasswordModal() {
    document.getElementById('changePasswordModal').style.display = 'none';
}

// পাসওয়ার্ড আপডেট হ্যান্ডলার
async function handleUpdatePassword(e) {
    e.preventDefault();

    const oldPass = document.getElementById('oldPassword').value;
    const newPass = document.getElementById('newPassword').value;
    const confirmPass = document.getElementById('confirmNewPassword').value;

    if (newPass !== confirmPass) {
        showNotification('নতুন পাসওয়ার্ড মিলছে না!', 'error');
        return;
    }

    const submitBtn = document.getElementById('updatePassBtn');
    submitBtn.disabled = true;
    submitBtn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> আপডেট হচ্ছে...';

    try {
        const session = JSON.parse(localStorage.getItem('adminSession') || sessionStorage.getItem('adminSession'));

        // পুরাতন পাসওয়ার্ড চেক
        const { data: admin, error: fetchError } = await window.supabaseClient
            .from('admins')
            .select('*')
            .eq('id', session.id)
            .single();

        if (fetchError) throw fetchError;

        if (admin.password_hash !== oldPass) {
            showNotification('পুরাতন পাসওয়ার্ড ভুল!', 'error');
            return;
        }

        // নতুন পাসওয়ার্ড আপডেট
        const { error: updateError } = await window.supabaseClient
            .from('admins')
            .update({ password_hash: newPass })
            .eq('id', session.id);

        if (updateError) throw updateError;

        showNotification('পাসওয়ার্ড সফলভাবে পরিবর্তন করা হয়েছে', 'success');
        closeChangePasswordModal();

    } catch (error) {
        console.error('Password update error:', error);
        showNotification('পাসওয়ার্ড পরিবর্তন করতে সমস্যা হয়েছে', 'error');
    } finally {
        submitBtn.disabled = false;
        submitBtn.innerHTML = 'আপডেট করুন';
    }
}

// নতুন এডমিন মোডাল
function showAddAdminModal() {
    document.getElementById('addAdminForm').reset();
    document.getElementById('addAdminModal').style.display = 'block';
    document.getElementById('adminDropdownMenu').classList.remove('active');
}

function closeAddAdminModal() {
    document.getElementById('addAdminModal').style.display = 'none';
}

// নতুন এডমিন হ্যান্ডলার
async function handleAddNewAdmin(e) {
    e.preventDefault();

    const username = document.getElementById('newAdminUsername').value.trim();
    const password = document.getElementById('newAdminPassword').value;
    const role = document.getElementById('newAdminRole').value;

    const submitBtn = document.getElementById('saveAdminBtn');
    submitBtn.disabled = true;
    submitBtn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> সেভ হচ্ছে...';

    try {
        const { error } = await window.supabaseClient
            .from('admins')
            .insert([{
                username,
                password_hash: password,
                role
            }]);

        if (error) throw error;

        showNotification('নতুন এডমিন সফলভাবে যোগ করা হয়েছে', 'success');
        closeAddAdminModal();

    } catch (error) {
        console.error('Add admin error:', error);
        showNotification('এডমিন যোগ করতে সমস্যা হয়েছে (হয়তো ইউজারনেমটি ইতিমধ্যে আছে)', 'error');
    } finally {
        submitBtn.disabled = false;
        submitBtn.innerHTML = 'অ্যাড করুন';
    }
}

// গ্রাফ এবং চার্ট ভেরিয়েবল
let incomeChart = null;

// গ্রাফ ফিল্টার হ্যান্ডলার
async function filterGraph(range) {
    // অ্যাক্টিভ ক্লাস আপডেট করুন
    const buttons = document.querySelectorAll('.graph-filters .filter-btn');
    buttons.forEach(btn => btn.classList.remove('active'));

    // ইভেন্ট সোর্স থেকে বাটন খুঁজে বের করুন (যদি সরাসরি ক্লিক হয়)
    if (event && event.target && event.target.classList.contains('filter-btn')) {
        event.target.classList.add('active');
    } else {
        // রেঞ্জ অনুযায়ী ডিফল্ট বাটন সিলেক্ট করুন
        buttons.forEach(btn => {
            if (btn.getAttribute('onclick')?.includes(`'${range}'`)) {
                btn.classList.add('active');
            }
        });
    }

    try {
        let startDate = new Date();
        let endDate = new Date();
        let labels = [];
        let queryRange = '';

        switch (range) {
            case 'day':
                startDate.setHours(0, 0, 0, 0);
                endDate.setHours(23, 59, 59, 999);
                queryRange = 'Daily';
                break;
            case 'week':
                startDate.setDate(startDate.getDate() - 7);
                queryRange = 'Weekly';
                break;
            case 'month':
                startDate.setMonth(startDate.getMonth() - 1);
                queryRange = 'Monthly';
                break;
            case 'year':
                startDate.setFullYear(startDate.getFullYear() - 1);
                queryRange = 'Yearly';
                break;
            case 'custom':
                const customStart = document.getElementById('graphStartDate').value;
                const customEnd = document.getElementById('graphEndDate').value;
                if (!customStart || !customEnd) return;
                startDate = new Date(customStart);
                endDate = new Date(customEnd);
                endDate.setHours(23, 59, 59, 999);
                queryRange = 'Custom';
                break;
        }

        // আয় ডেটা সংগ্রহ করুন (Payments + Transactions)
        const { data: payments } = await window.supabaseClient
            .from('payments')
            .select('amount, payment_date')
            .eq('status', 'approved')
            .gte('payment_date', startDate.toISOString().split('T')[0])
            .lte('payment_date', endDate.toISOString().split('T')[0]);

        const { data: otherIncome } = await window.supabaseClient
            .from('transactions')
            .select('amount, date, created_at')
            .eq('type', 'income')
            .gte('created_at', startDate.toISOString())
            .lte('created_at', endDate.toISOString());

        // ডেটা প্রসেসিং
        const incomeMap = {};

        // সিলেক্টেড রেঞ্জের সব তারিখ ম্যাপে ০ দিয়ে ফিল করুন
        let current = new Date(startDate);
        while (current <= endDate) {
            const dateStr = current.toISOString().split('T')[0];
            incomeMap[dateStr] = 0;
            current.setDate(current.getDate() + 1);
        }

        // পেমেন্টস অ্যামাউন্ট অ্যাড করুন
        payments?.forEach(p => {
            const date = p.payment_date;
            if (incomeMap.hasOwnProperty(date)) {
                incomeMap[date] += parseFloat(p.amount || 0);
            }
        });

        // অন্যান্য আয় অ্যামাউন্ট অ্যাড করুন
        otherIncome?.forEach(t => {
            const date = (t.date || t.created_at).split('T')[0];
            if (incomeMap.hasOwnProperty(date)) {
                incomeMap[date] += parseFloat(t.amount || 0);
            }
        });

        // গ্রাফের জন্য লিস্ট তৈরি করুন (ক্রমানুসারে)
        const sortedDates = Object.keys(incomeMap).sort();
        const todayStr = new Date().toISOString().split('T')[0];

        const chartLabels = sortedDates.map(d => {
            const dateObj = new Date(d);
            if (d === todayStr) return 'Today';

            const dayNum = dateObj.getDate();
            const dayName = dateObj.toLocaleDateString('en-US', { weekday: 'short' });
            return `${dayNum} ${dayName}`;
        });

        const chartData = sortedDates.map(d => incomeMap[d]);

        updateIncomeChart(chartLabels, chartData);

    } catch (error) {
        console.error('Error filtering graph:', error);
    }
}

// চার্ট আপডেট ফাংশন
function updateIncomeChart(labels, data) {
    const ctx = document.getElementById('incomeChart');
    if (!ctx) return;

    if (incomeChart) {
        incomeChart.destroy();
    }

    // শেষ পয়েন্টের কালার আলাদা করার জন্য
    const pointBackgroundColors = data.map((_, index) =>
        index === data.length - 1 ? '#fbbf24' : '#4f46e5'
    );
    const pointRadii = data.map((_, index) =>
        index === data.length - 1 ? 7 : 4
    );

    incomeChart = new Chart(ctx, {
        type: 'line',
        data: {
            labels: labels,
            datasets: [{
                label: 'আয়',
                data: data,
                borderColor: '#4f46e5',
                backgroundColor: 'rgba(79, 70, 229, 0.1)',
                borderWidth: 2,
                tension: 0.4,
                fill: true,
                pointBackgroundColor: pointBackgroundColors,
                pointBorderColor: '#fff',
                pointBorderWidth: 2,
                pointRadius: pointRadii,
                pointHoverRadius: 8,
                pointHoverBackgroundColor: '#4f46e5',
                pointHoverBorderColor: '#fff',
                pointHoverBorderWidth: 2
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            interaction: {
                intersect: false,
                mode: 'index',
            },
            plugins: {
                legend: {
                    display: false
                },
                tooltip: {
                    backgroundColor: '#1e293b',
                    titleColor: '#fff',
                    bodyColor: '#fff',
                    padding: 12,
                    cornerRadius: 8,
                    displayColors: false,
                    callbacks: {
                        label: function (context) {
                            return context.label + ': ' + formatCurrency(context.raw);
                        },
                        title: function () {
                            return ''; // টাইটেল খালি রাখলাম রেফারেন্সের মতো
                        }
                    }
                }
            },
            scales: {
                y: {
                    beginAtZero: true,
                    grid: {
                        color: 'rgba(0, 0, 0, 0.03)',
                        drawBorder: false
                    },
                    border: {
                        display: false
                    },
                    ticks: {
                        callback: function (value) {
                            return value > 0 ? formatCurrency(value) : '0.00 ৳';
                        },
                        font: {
                            size: 11,
                            family: "'Segoe UI', 'bn-font'"
                        },
                        color: '#94a3b8'
                    }
                },
                x: {
                    grid: {
                        display: false
                    },
                    border: {
                        display: false
                    },
                    ticks: {
                        font: {
                            size: 11,
                            family: "'Segoe UI', 'bn-font'"
                        },
                        color: '#94a3b8'
                    }
                }
            }
        }
    });
}

// ফাইল শেষ

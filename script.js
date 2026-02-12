// DOM লোড হওয়ার পর
document.addEventListener('DOMContentLoaded', function () {
    // সাইট সেটিংস লোড করুন
    loadSiteSettings();

    // হ্যামবার্গার মেনু টগল
    const hamburger = document.querySelector('.hamburger');
    const navMenu = document.querySelector('.nav-menu');

    if (hamburger) {
        hamburger.addEventListener('click', function () {
            hamburger.classList.toggle('active');
            navMenu.classList.toggle('active');
        });

        // মেনু আইটেমে ক্লিক করলে মেনু বন্ধ করুন
        document.querySelectorAll('.nav-menu a').forEach(item => {
            item.addEventListener('click', function () {
                hamburger.classList.remove('active');
                navMenu.classList.remove('active');
            });
        });
    }

    // সুপাবেস থেকে পোস্ট ডেটা লোড করুন
    loadFinancialSummary();
    loadPosts();

    // ওয়েবসাইট টাইটেল অনুযায়ী ফিড টাইটেল সেট করুন
    const siteTitle = document.querySelector('.logo h1')?.textContent || 'জন কল্যাণ সমিতি';
    const feedTitleEl = document.getElementById('newsFeedTitle');
    if (feedTitleEl) {
        feedTitleEl.textContent = siteTitle + ' পোস্টগুলি';
    }

    // ফিল্টার বাটন ইভেন্ট লিসেনার
    const filterButtons = document.querySelectorAll('.filter-btn');
    filterButtons.forEach(button => {
        button.addEventListener('click', function () {
            // সব বাটন থেকে active ক্লাস রিমুভ করুন
            filterButtons.forEach(btn => btn.classList.remove('active'));
            // ক্লিক করা বাটনে active ক্লাস যোগ করুন
            this.classList.add('active');

            // ফিল্টার প্রয়োগ করুন
            const filter = this.getAttribute('data-filter');
            filterMemberCards(filter);
        });
    });
});

// সাইট সেটিংস লোড করুন
function loadSiteSettings() {
    const saved = localStorage.getItem('siteSettings');
    if (saved) {
        const settings = JSON.parse(saved);

        // টাইটেল আপডেট
        if (settings.siteName) {
            document.title = settings.siteName;
            const logoText = document.querySelector('.logo h1');
            if (logoText) logoText.textContent = settings.siteName;

            const footerText = document.querySelector('.footer-section h3');
            if (footerText) footerText.textContent = settings.siteName;

            const copyrightText = document.querySelector('.footer-bottom p');
            if (copyrightText) copyrightText.innerHTML = `&copy; ${new Date().getFullYear()} ${settings.siteName} | সর্বস্বত্ব সংরক্ষিত`;
        }

        // লোগো আপডেট
        if (settings.logoUrl) {
            const logoImg = document.querySelector('.logo img');
            if (logoImg) logoImg.src = settings.logoUrl;
        }

        // কন্টাক্ট ইনফো আপডেট (যদি থাকে)
        if (settings.contactEmail) {
            const emailEl = document.querySelector('.footer-section p:nth-child(2)'); // অনুমানের ভিত্তিতে
            if (emailEl && emailEl.textContent.includes('ইমেইল')) emailEl.textContent = `ইমেইল: ${settings.contactEmail}`;
        }
        if (settings.contactPhone) {
            const phoneEl = document.querySelector('.footer-section p:nth-child(3)'); // অনুমানের ভিত্তিতে
            if (phoneEl && phoneEl.textContent.includes('ফোন')) phoneEl.textContent = `ফোন: ${settings.contactPhone}`;
        }
    }
}

// সদস্য লোড ফাংশন
async function loadMembers() {
    try {
        // সুপাবেস থেকে সদস্য ডেটা লোড করুন
        const { data: members, error } = await window.supabaseClient
            .from('members')
            .select('*')
            .eq('is_active', true);

        if (error) throw error;

        // সদস্য কাউন্ট আপডেট করুন
        const totalCountEl = document.getElementById('total-count');
        if (totalCountEl) totalCountEl.textContent = members?.length || 0;

        // প্রতিটি সদস্যের জন্য পেমেন্ট স্ট্যাটাস চেক করুন
        let paidCount = 0;
        let pendingCount = 0;

        const membersContainer = document.getElementById('members-container');
        if (membersContainer && members) {
            membersContainer.innerHTML = '';

            for (const member of members) {
                // সদস্যের সর্বশেষ পেমেন্ট চেক করুন
                const { data: payment } = await window.supabaseClient
                    .from('payments')
                    .select('payment_date')
                    .eq('member_id', member.id)
                    .eq('status', 'approved')
                    .order('payment_date', { ascending: false })
                    .limit(1)
                    .maybeSingle();

                const isPaid = payment && isCurrentMonthPaid(payment.payment_date);

                if (isPaid) paidCount++;
                else pendingCount++;

                // সদস্যের ছবি লজিক
                const photoHtml = member.photo_url ?
                    `<img src="${member.photo_url}" alt="${member.name}" class="member-photo-main" onclick="viewFullImage('${member.photo_url}', '${member.name}')">` :
                    `<div class="member-photo-placeholder-main"><i class="fas fa-user"></i></div>`;

                const memberCard = `
                    <div class="member-card ${isPaid ? 'paid' : 'pending'}" data-status="${isPaid ? 'paid' : 'pending'}">
                        <div class="member-photo-container">
                            ${photoHtml}
                            <div class="status-badge-overlay ${isPaid ? 'paid' : 'pending'}">
                                ${isPaid ? '<i class="fas fa-check-circle"></i> পরিশোধিত' : '<i class="fas fa-clock"></i> বকেয়া'}
                            </div>
                        </div>
                        <div class="member-card-body">
                            <div class="member-info-content">
                                <h3 class="member-name">${member.name}</h3>
                                <p class="member-position">${member.position || 'সাধারণ সদস্য'}</p>
                                <div class="member-details-grid">
                                    <div class="detail-item">
                                        <i class="fas fa-phone"></i>
                                        <span>${member.phone || 'নেই'}</span>
                                    </div>
                                    <div class="detail-item">
                                        <i class="fas fa-calendar-alt"></i>
                                        <span>যোগদান: ${formatDate(member.join_date)}</span>
                                    </div>
                                </div>
                            </div>
                        </div>
                    </div>
                `;
                membersContainer.innerHTML += memberCard;
            }

            // কাউন্ট আপডেট করুন
            const paidCountEl = document.getElementById('paid-count');
            const pendingCountEl = document.getElementById('pending-count');

            if (paidCountEl) paidCountEl.textContent = paidCount;
            if (pendingCountEl) pendingCountEl.textContent = pendingCount;
        }

    } catch (error) {
        console.error('Error loading members:', error);
        showNotification('সদস্য ডেটা লোড করতে সমস্যা হয়েছে', 'error');
    }
}

// সদস্য কার্ড তৈরি করুন
// এই ফাংশনটি এখন আর ব্যবহার করা হচ্ছে না কারণ কার্ড তৈরির লজিক loadMembers ফাংশনে ইনলাইন করা হয়েছে।
// তবে, যদি ভবিষ্যতে এটি আবার প্রয়োজন হয়, তাহলে এটি এখানে থাকতে পারে।
/*
function createMemberCard(member, payment, isPaid) {
    const card = document.createElement('div');
    card.className = 'member-card';
    card.setAttribute('data-status', isPaid ? 'paid' : 'pending');

    // যোগ হওয়ার তারিখ থেকে কত দিন হয়েছে
    const joinDate = new Date(member.join_date);
    const today = new Date();
    const diffTime = Math.abs(today - joinDate);
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));

    const lastPaymentDate = payment ? formatDate(payment.payment_date) : 'কোন পেমেন্ট নেই';

    card.innerHTML = `
        <div class="member-image">
            ${member.profile_image ?
            `<img src="${member.profile_image}" alt="${member.name}">` :
            `<i class="fas fa-user-circle"></i>`
        }
        </div>
        <div class="member-info">
            <h3 class="member-name">${member.name}</h3>
            <p class="member-position">${member.position || 'সাধারণ সদস্য'}</p>
            <div class="member-details">
                <p><i class="far fa-calendar-alt"></i> যোগদান: ${diffDays} দিন আগে</p>
                <p><i class="far fa-calendar-check"></i> শেষ পেমেন্ট: ${lastPaymentDate}</p>
                <p><i class="fas fa-phone"></i> ${member.phone || 'নেই'}</p>
            </div>
            <span class="payment-status-badge ${isPaid ? 'paid' : 'pending'}">
                ${isPaid ? 'পেমেন্ট সম্পূর্ণ' : 'পেমেন্ট বকেয়া'}
            </span>
        </div>
    `;

    return card;
}
*/

// বর্তমান মাসে পেমেন্ট হয়েছে কিনা চেক করুন
function isCurrentMonthPaid(paymentDate) {
    if (!paymentDate) return false;

    const payment = new Date(paymentDate);
    const now = new Date();

    return payment.getMonth() === now.getMonth() &&
        payment.getFullYear() === now.getFullYear();
}

// আর্থিক সারসংক্ষেপ লোড করুন
async function loadFinancialSummary() {
    try {
        // ১. অনুমোদিত পেমেন্ট থেকে মোট আয় হিসাব করুন
        const { data: paymentsData, error: paymentsError } = await window.supabaseClient
            .from('payments')
            .select('amount')
            .eq('status', 'approved');

        if (paymentsError) throw paymentsError;

        const totalPaymentsIncome = paymentsData?.reduce((sum, p) => sum + parseFloat(p.amount || 0), 0) || 0;

        // ২. ট্রানজেকশন টেবিল থেকে অন্য কোনো আয় থাকলে তা নিন (ঐচ্ছিক)
        const { data: otherIncomeData } = await window.supabaseClient
            .from('transactions')
            .select('amount')
            .eq('type', 'income');

        const otherIncome = otherIncomeData?.reduce((sum, t) => sum + parseFloat(t.amount || 0), 0) || 0;

        const totalIncome = totalPaymentsIncome + otherIncome;

        // ৩. মোট ব্যয় হিসাব করুন
        const { data: expenseData, error: expenseError } = await window.supabaseClient
            .from('transactions')
            .select('amount')
            .eq('type', 'expense');

        if (expenseError) throw expenseError;

        const totalExpense = expenseData?.reduce((sum, transaction) =>
            sum + parseFloat(transaction.amount || 0), 0) || 0;

        // ৪. ব্যালেন্স হিসাব করুন
        const currentBalance = totalIncome - totalExpense;

        // UI আপডেট করুন
        const totalIncomeEl = document.getElementById('total-income');
        const totalExpenseEl = document.getElementById('total-expense');
        const currentBalanceEl = document.getElementById('current-balance');

        if (totalIncomeEl) totalIncomeEl.textContent = formatCurrency(totalIncome);
        if (totalExpenseEl) totalExpenseEl.textContent = formatCurrency(totalExpense);
        if (currentBalanceEl) currentBalanceEl.textContent = formatCurrency(currentBalance);

    } catch (error) {
        console.error('Error loading financial summary:', error);
    }
}

// মুদ্রা ফরম্যাট করুন
function formatCurrency(amount) {
    return new Intl.NumberFormat('bn-BD', {
        style: 'currency',
        currency: 'BDT',
        minimumFractionDigits: 0,
        maximumFractionDigits: 0
    }).format(amount);
}

// তারিখ ফরম্যাট করুন
function formatDate(dateString) {
    if (!dateString) return 'N/A';
    const date = new Date(dateString);
    return date.toLocaleDateString('bn-BD', {
        day: 'numeric',
        month: 'long',
        year: 'numeric'
    });
}

// তারিখ ও সময় ফরম্যাট করুন (এডমিনের লোকাল সময় অনুযায়ী)
function formatDateTime(dateString) {
    if (!dateString) return 'N/A';
    const date = new Date(dateString);
    return date.toLocaleString('bn-BD', {
        day: 'numeric',
        month: 'long',
        year: 'numeric',
        hour: 'numeric',
        minute: 'numeric',
        second: 'numeric',
        hour12: true
    });
}

// নোটিফিকেশন দেখান
function showNotification(message, type = 'info') {
    // নোটিফিকেশন এলিমেন্ট তৈরি করুন
    const notification = document.createElement('div');
    notification.className = `notification notification-${type}`;
    notification.innerHTML = `
        <i class="fas ${type === 'success' ? 'fa-check-circle' : type === 'error' ? 'fa-exclamation-circle' : 'fa-info-circle'}"></i>
        <span>${message}</span>
    `;

    // স্টাইল যোগ করুন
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

    // 3 সেকেন্ড পর রিমুভ করুন
    setTimeout(() => {
        notification.style.animation = 'slideOut 0.3s ease';
        setTimeout(() => {
            notification.remove();
        }, 300);
    }, 3000);
}

// ফু্ল-স্ক্রিন ইমেজ ভিউয়ার
function viewFullImage(url, name) {
    let modal = document.getElementById('imageViewerModal');
    if (!modal) {
        modal = document.createElement('div');
        modal.id = 'imageViewerModal';
        modal.className = 'image-viewer-modal';
        modal.innerHTML = `
            <span class="close-viewer">&times;</span>
            <div class="viewer-content">
                <img id="viewerImg" src="" alt="Full View">
                <p id="viewerCaption"></p>
            </div>
        `;
        document.body.appendChild(modal);

        modal.querySelector('.close-viewer').onclick = () => {
            modal.style.display = 'none';
            document.body.style.overflow = 'auto';
        };

        modal.onclick = (e) => {
            if (e.target === modal) {
                modal.style.display = 'none';
                document.body.style.overflow = 'auto';
            }
        };
    }

    const img = document.getElementById('viewerImg');
    const caption = document.getElementById('viewerCaption');
    img.src = url;
    caption.textContent = name || '';
    modal.style.display = 'flex';
    document.body.style.overflow = 'hidden';
}

// অ্যানিমেশন স্টাইল যোগ করুন
const styleRules = document.createElement('style');
styleRules.textContent = `
    @keyframes slideIn {
        from {
            transform: translateX(100%);
            opacity: 0;
        }
        to {
            transform: translateX(0);
            opacity: 1;
        }
    }
    
    @keyframes slideOut {
        from {
            transform: translateX(0);
            opacity: 1;
        }
        to {
            transform: translateX(100%);
            opacity: 0;
        }
    }
`;
document.head.appendChild(styleRules);

// --- গ্লোবাল ভেরিয়েবল ---
let currentPostId = null;

// --- পোস্ট ও ফিড ফাংশনস ---

async function loadPosts() {
    const container = document.getElementById('posts-container');
    if (!container) return;

    try {
        const { data: posts, error } = await window.supabaseClient
            .from('posts')
            .select('*')
            .order('created_at', { ascending: false });

        if (error) throw error;

        if (!posts || posts.length === 0) {
            container.innerHTML = `<div class="empty-state" style="text-align:center; padding:2rem; width:100%; grid-column:1/-1;"><i class="fas fa-newspaper" style="font-size:3rem; color:#ccc;"></i><p>এখনো কোনো আপডেট পোস্ট করা হয়নি</p></div>`;
            return;
        }

        container.innerHTML = '';

        for (const post of posts) {
            const isLiked = localStorage.getItem(`liked_${post.id}`);

            // পোস্টের কমেন্ট সংখ্যা জানুন
            const { count: commentCount } = await window.supabaseClient
                .from('comments')
                .select('*', { count: 'exact', head: true })
                .eq('post_id', post.id);

            const postEl = document.createElement('div');
            postEl.className = 'post-card';
            postEl.style.cursor = 'pointer';
            postEl.onclick = (e) => {
                if (!e.target.closest('.post-actions')) {
                    openPostDetail(post.id);
                }
            };

            const isLong = post.content && post.content.length > 150;
            const displayContent = isLong ? post.content.substring(0, 150) + '...' : post.content;

            postEl.innerHTML = `
                ${post.image_url ? `<img src="${post.image_url}" class="post-image" alt="${post.title}">` : ''}
                <div class="post-body">
                    <h3 class="post-title">${post.title}</h3>
                    <p class="post-content" style="display: -webkit-box; -webkit-line-clamp: 3; -webkit-box-orient: vertical; overflow: hidden;">
                        ${displayContent}
                        ${isLong ? `<span style="color: var(--primary-color); font-weight: 600;"> আরও দেখুন</span>` : ''}
                    </p>
                    <div class="post-meta">
                        <span><i class="fas fa-calendar-alt"></i> ${formatDate(post.created_at)}</span>
                    </div>
                    <div class="post-actions" style="margin-top: auto;">
                        <button class="action-btn ${isLiked ? 'liked' : ''}" onclick="likePost('${post.id}', this, event)">
                            <i class="fas fa-thumbs-up"></i> <span class="like-count">${post.likes || 0}</span>
                        </button>
                        <button class="action-btn" onclick="openPostDetail('${post.id}')">
                            <i class="fas fa-comment"></i> <span class="comment-count">${commentCount || 0}</span>
                        </button>
                    </div>
                </div>
            `;
            container.appendChild(postEl);
        }

    } catch (error) {
        console.error('Error loading posts:', error);
    }
}

// --- মোডাল লজিক ---

async function openPostDetail(postId) {
    currentPostId = postId;
    const modal = document.getElementById('postDetailModal');
    if (!modal) return;

    try {
        const { data: post, error } = await window.supabaseClient
            .from('posts')
            .select('*')
            .eq('id', postId)
            .single();

        if (error) throw error;

        // UI আপডেট
        document.getElementById('modalPostTitle').textContent = post.title;
        document.getElementById('modalPostContent').textContent = post.content;
        document.getElementById('modalPostMeta').innerHTML = `<i class="fas fa-calendar-alt"></i> ${formatDateTime(post.created_at)}`;

        const imgCont = document.getElementById('modalPostImageCont');
        const img = document.getElementById('modalPostImage');
        if (post.image_url) {
            img.src = post.image_url;
            imgCont.style.display = 'flex';
        } else {
            imgCont.style.display = 'none';
        }

        // ইউজারনেম চেক
        checkVisitorUsername();

        // কমেন্ট লোড
        await refreshModalComments(postId);

        modal.style.display = 'block';
        document.body.style.overflow = 'hidden';

    } catch (error) {
        console.error('Error opening post:', error);
    }
}

function closePostDetail() {
    const modal = document.getElementById('postDetailModal');
    if (modal) {
        modal.style.display = 'none';
        document.body.style.overflow = 'auto';
        currentPostId = null;
    }
}

async function refreshModalComments(postId) {
    const list = document.getElementById('modalCommentsList');
    list.innerHTML = '<div style="text-align: center; color: #999;"><i class="fas fa-spinner fa-spin"></i> লোড হচ্ছে...</div>';

    try {
        const { data: comments, error } = await window.supabaseClient
            .from('comments')
            .select('*')
            .eq('post_id', postId)
            .order('created_at', { ascending: true });

        if (error) throw error;

        if (!comments || comments.length === 0) {
            list.innerHTML = '<p style="text-align: center; color: #999; font-size: 0.9rem;">এখনো কোনো কমেন্ট নেই। প্রথম কমেন্টটি আপনি করুন!</p>';
            return;
        }

        list.innerHTML = comments.map(c => `
            <div class="comment-item" style="background: white; padding: 10px 15px; border-radius: 12px; border: 1px solid #e2e8f0; font-size: 0.9rem; margin-bottom: 0.8rem;">
                <div style="font-weight: 700; color: #1e293b; margin-bottom: 3px;">${escapeHtml(c.user_name)}</div>
                <div style="color: #4b5563;">${escapeHtml(c.comment_text)}</div>
                <small style="color: #94a3b8; font-size: 0.7rem;">${formatDate(c.created_at)}</small>
            </div>
        `).join('');

    } catch (error) {
        console.error('Error refreshing comments:', error);
    }
}

// --- ইউজারনেম লজিক ---

function checkVisitorUsername() {
    const savedName = localStorage.getItem('visitor_name');
    const hint = document.getElementById('usernameHint');
    const display = document.getElementById('currentUsernameDisplay');

    if (savedName) {
        display.textContent = savedName;
        hint.style.display = 'block';
    } else {
        hint.style.display = 'none';
    }
}

function promptForUsername() {
    let name = prompt('আপনার নাম লিখুন (কমেন্ট করার জন্য প্রোফাইল নাম হিসেবে ব্যবহার হবে):');
    if (name && name.trim()) {
        localStorage.setItem('visitor_name', name.trim());
        checkVisitorUsername();
        return name.trim();
    }
    return null;
}

function changeUsername(e) {
    e.preventDefault();
    promptForUsername();
}

// --- ইন্টারঅ্যাকশন ফাংশনস ---

async function likePost(postId, btn, event) {
    if (event) event.stopPropagation();

    if (localStorage.getItem(`liked_${postId}`)) {
        showNotification('আপনি ইতিমধ্যে এটি লাইক করেছেন', 'info');
        return;
    }

    try {
        const countSpan = btn.querySelector('.like-count');
        let currentLikes = parseInt(countSpan.textContent);

        const { error } = await window.supabaseClient
            .from('posts')
            .update({ likes: currentLikes + 1 })
            .eq('id', postId);

        if (error) throw error;

        localStorage.setItem(`liked_${postId}`, 'true');
        btn.classList.add('liked');
        countSpan.textContent = currentLikes + 1;

    } catch (error) {
        console.error('Error liking post:', error);
    }
}

async function submitModalComment(event) {
    event.preventDefault();
    if (!currentPostId) return;

    let userName = localStorage.getItem('visitor_name');
    if (!userName) {
        userName = promptForUsername();
        if (!userName) return;
    }

    const input = document.getElementById('modalCommentInput');
    const text = input.value;
    const form = event.target;
    const btn = form.querySelector('button');

    btn.disabled = true;

    try {
        const { error } = await window.supabaseClient
            .from('comments')
            .insert([{
                post_id: currentPostId,
                user_name: userName,
                comment_text: text
            }]);

        if (error) throw error;

        input.value = '';
        await refreshModalComments(currentPostId);
        loadPosts(); // হোমপেজের কমেন্ট সংখ্যা আপডেট করতে
        showNotification('আপনার কমেন্ট সফলভাবে পোস্ট হয়েছে', 'success');

    } catch (error) {
        console.error('Error submitting comment:', error);
        showNotification('কমেন্ট পোস্ট করতে সমস্যা হয়েছে', 'error');
    } finally {
        btn.disabled = false;
    }
}

// HTML Escape helper
function escapeHtml(text) {
    if (!text) return '';
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
}

// ফিল্টার ফাংশন
function filterMemberCards(filter) {
    const memberCards = document.querySelectorAll('.member-card');

    memberCards.forEach(card => {
        const status = card.getAttribute('data-status');

        if (filter === 'all') {
            card.style.display = 'block';
        } else if (filter === status) {
            card.style.display = 'block';
        } else {
            card.style.display = 'none';
        }
    });
}

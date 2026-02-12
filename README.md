# জন কল্যাণ সমিতি (Community Welfare Society)

একটি সম্পূর্ণ ওয়েব-ভিত্তিক সমিতি ব্যবস্থাপনা সিস্টেম যা সদস্য, পেমেন্ট এবং আর্থিক লেনদেন পরিচালনা করে।

## 🌟 বৈশিষ্ট্য

### পাবলিক ফিচার
- ✅ সদস্য তালিকা দেখা
- ✅ পেমেন্ট স্ট্যাটাস ট্র্যাকিং (পেইড/পেন্ডিং)
- ✅ আর্থিক সারসংক্ষেপ
- ✅ অনলাইন পেমেন্ট সাবমিশন
- ✅ রিপোর্ট দেখা
- ✅ সার্চ এবং ফিল্টার

### এডমিন ফিচার
- ✅ সদস্য ব্যবস্থাপনা (যোগ/সম্পাদনা/মুছে ফেলা)
- ✅ পেমেন্ট এপ্রুভাল সিস্টেম
- ✅ আর্থিক লেনদেন ট্র্যাকিং
- ✅ ড্যাশবোর্ড সহ পরিসংখ্যান
- ✅ ডেটা এক্সপোর্ট
- ✅ সুরক্ষিত লগইন সিস্টেম

## 🚀 টেকনোলজি স্ট্যাক

- **Frontend**: HTML5, CSS3, JavaScript (Vanilla)
- **Backend**: Supabase (PostgreSQL)
- **Authentication**: Session-based login
- **Storage**: Supabase Storage (for payment screenshots)
- **Icons**: Font Awesome 6.4.0

## 📁 প্রজেক্ট স্ট্রাকচার

```
kollan/
├── index.html              # হোমপেজ
├── script.js               # মেইন জাভাস্ক্রিপ্ট
├── style.css               # মেইন স্টাইলশীট
├── config.js               # Supabase কনফিগারেশন
├── DATABASE_SETUP.md       # ডেটাবেস সেটআপ গাইড
├── README.md               # এই ফাইল
├── admin/
│   ├── login.html          # এডমিন লগইন পেজ
│   ├── admin-login.js      # লগইন লজিক
│   ├── admin-panel.html    # এডমিন ড্যাশবোর্ড
│   ├── admin-panel.js      # এডমিন প্যানেল লজিক
│   └── admin-style.css     # এডমিন প্যানেল স্টাইল
├── members/
│   └── index.html          # সদস্য তালিকা পেজ
├── reports/
│   └── index.html          # রিপোর্ট পেজ
└── payments/
    └── payment.html        # পেমেন্ট সাবমিশন পেজ
```

## 🛠️ সেটআপ নির্দেশাবলী

### 1. Supabase প্রজেক্ট তৈরি করুন

1. [Supabase](https://supabase.com) এ যান এবং একটি নতুন প্রজেক্ট তৈরি করুন
2. প্রজেক্ট URL এবং anon key কপি করুন

### 2. কনফিগারেশন আপডেট করুন

`config.js` ফাইলে আপনার Supabase credentials যোগ করুন:

```javascript
const SUPABASE_CONFIG = {
    url: 'YOUR_SUPABASE_URL',
    anonKey: 'YOUR_SUPABASE_ANON_KEY'
};
```

### 3. ডেটাবেস সেটআপ করুন

`DATABASE_SETUP.md` ফাইলের নির্দেশাবলী অনুসরণ করে সব টেবিল তৈরি করুন।

**গুরুত্বপূর্ণ:** ডিফল্ট লগইন:
- Username: `admin`
- Password: `admin123`

### 4. লোকাল সার্ভার রান করুন

যেকোনো HTTP সার্ভার ব্যবহার করুন:

```bash
# Python 3
python -m http.server 8000

# Node.js (http-server)
npx http-server

# VS Code Live Server extension
# অথবা যেকোনো লোকাল সার্ভার
```

### 5. ব্রাউজারে খুলুন

`http://localhost:8000` এ যান

## 🎨 কাস্টমাইজেশন

### রঙ পরিবর্তন করুন

`style.css` এর `:root` সেকশনে CSS variables আপডেট করুন:

```css
:root {
    --primary-color: #2563eb;    /* প্রাইমারি রঙ */
    --secondary-color: #10b981;  /* সেকেন্ডারি রঙ */
    --danger-color: #ef4444;     /* বিপদ রঙ */
    --warning-color: #f59e0b;    /* সতর্কতা রঙ */
}
```

### লোগো যোগ করুন

নেভবারে লোগো যোগ করতে `index.html` এবং অন্যান্য পেজে:

```html
<div class="logo">
    <img src="path/to/logo.png" alt="Logo">
    <h1>জন কল্যাণ সমিতি</h1>
</div>
```

## 🐛 সমস্যা সমাধান

### সদস্য লোড হচ্ছে না?
- Supabase credentials চেক করুন
- Browser console এ error দেখুন
- টেবিল সঠিকভাবে তৈরি করা আছে কিনা চেক করুন

### পেমেন্ট সাবমিট হচ্ছে না?
- `payment-screenshots` storage bucket তৈরি করেছেন কিনা চেক করুন
- Bucket public করা আছে কিনা চেক করুন

### লগইন কাজ করছে না?
- ডিফল্ট এডমিন তৈরি করেছেন কিনা চেক করুন
- Username এবং password সঠিক আছে কিনা চেক করুন
- Browser console এ error দেখুন

### এডমিন প্যানেল ডিজাইন দেখাচ্ছে না?
- `admin-style.css` ফাইল সঠিকভাবে লিংক করা আছে কিনা চেক করুন
- Browser cache ক্লিয়ার করুন (Ctrl+Shift+R)

## 📝 লাইসেন্স

এই প্রজেক্ট ব্যক্তিগত এবং কমিউনিটি ব্যবহারের জন্য।

## 🤝 সহায়তা

সমস্যা বা প্রশ্নের জন্য যোগাযোগ করুন:
- Email: info@example.com
- Phone: 01XXX-XXXXXX

## 📅 সংস্করণ ইতিহাস

### v1.0.0 (বর্তমান)
- ✅ মৌলিক সদস্য ব্যবস্থাপনা
- ✅ পেমেন্ট ট্র্যাকিং
- ✅ এডমিন প্যানেল (সম্পূর্ণ ডিজাইন সহ)
- ✅ রিপোর্ট সিস্টেম
- ✅ ফিল্টার এবং সার্চ
- ✅ লোডিং স্টেট এবং error handling
- ✅ সিম্পল সেটআপ (কোন জটিল কনফিগারেশন নেই)

---

**তৈরি করেছেন ❤️ দিয়ে জন কল্যাণ সমিতির জন্য**

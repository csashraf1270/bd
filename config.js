// সুপাবেস কনফিগারেশন
const SUPABASE_CONFIG = {
    url: 'https://gwuhrharfsmpxevadjjz.supabase.co',
    anonKey: 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Imd3dWhyaGFyZnNtcHhldmFkamp6Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3NzA4ODY4NjAsImV4cCI6MjA4NjQ2Mjg2MH0.RQrG0Anf1DfIL5BzTmoEvTJ5_ZORKPJFBiYmcMN5V-Y'
};

// সুপাবেস ক্লায়েন্ট ইনিশিয়ালাইজ করুন
let supabaseClient;

try {
    supabaseClient = window.supabase.createClient(
        SUPABASE_CONFIG.url,
        SUPABASE_CONFIG.anonKey
    );
} catch (error) {
    console.error('Supabase client initialization error:', error);
}

// গ্লোবাল ভ্যারিয়েবল হিসেবে সংরক্ষণ করুন
window.supabaseClient = supabaseClient;
window.SUPABASE_CONFIG = SUPABASE_CONFIG;
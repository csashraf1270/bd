# জন কল্যাণ সমিতি - ডেটাবেস সেটআপ গাইড

## Supabase টেবিল তৈরি করুন

আপনার Supabase প্রজেক্টের SQL Editor-এ নিচের SQL কোডগুলি রান করুন:

### 1. Members Table (সদস্য টেবিল)
```sql
CREATE TABLE members (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  name TEXT NOT NULL,
  position TEXT,
  phone TEXT,
  email TEXT,
  photo_url TEXT,
  join_date DATE DEFAULT CURRENT_DATE,
  subscription_type TEXT DEFAULT 'monthly', -- weekly, monthly, yearly, once
  is_active BOOLEAN DEFAULT true,
  created_at TIMESTAMP DEFAULT NOW()
);

-- বিদ্যমান টেবিলের জন্য: 
-- ALTER TABLE members ADD COLUMN subscription_type TEXT DEFAULT 'monthly';
```

### 2. Payments Table (পেমেন্ট টেবিল)
```sql
CREATE TABLE payments (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  member_id UUID REFERENCES members(id) ON DELETE CASCADE,
  amount DECIMAL(10,2) NOT NULL,
  payment_method TEXT,
  transaction_id TEXT,
  note TEXT,
  screenshot_url TEXT,
  payment_date DATE DEFAULT CURRENT_DATE,
  status TEXT DEFAULT 'pending' CHECK (status IN ('pending', 'approved', 'rejected')),
  approved_by UUID,
  approved_at TIMESTAMP,
  created_at TIMESTAMP DEFAULT NOW(),
  updated_at TIMESTAMP DEFAULT NOW()
);
```

### 3. Transactions Table (লেনদেন টেবিল)
```sql
CREATE TABLE transactions (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  type TEXT NOT NULL CHECK (type IN ('income', 'expense')),
  amount DECIMAL(10,2) NOT NULL,
  description TEXT,
  category TEXT,
  date DATE DEFAULT CURRENT_DATE,
  created_by UUID,
  created_at TIMESTAMP DEFAULT NOW(),
  updated_at TIMESTAMP DEFAULT NOW()
);
```

### 4. Admins Table (এডমিন টেবিল)
```sql
CREATE TABLE admins (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  username TEXT UNIQUE NOT NULL,
  email TEXT UNIQUE NOT NULL,
  password_hash TEXT NOT NULL,
  role TEXT DEFAULT 'admin' CHECK (role IN ('admin', 'super_admin')),
  is_active BOOLEAN DEFAULT true,
  created_at TIMESTAMP DEFAULT NOW(),
  updated_at TIMESTAMP DEFAULT NOW()
);
```

### 5. Storage Bucket তৈরি করুন (পেমেন্ট স্ক্রিনশটের জন্য)

Supabase Dashboard > Storage > Create Bucket:
- Bucket name: `payment-screenshots`
- Public bucket: ✅ Yes

#### এরপর নিচের SQL কোডটি রান করুন (ছবি আপলোড করার অনুমতি দিতে):
```sql
CREATE POLICY "Allow Public Upload" ON storage.objects FOR INSERT WITH CHECK (bucket_id = 'payment-screenshots');
CREATE POLICY "Allow Public Select" ON storage.objects FOR SELECT USING (bucket_id = 'payment-screenshots');
```

## প্রথম এডমিন তৈরি করুন

```sql
INSERT INTO admins (username, email, password_hash, role)
VALUES (
  'admin',
  'admin@example.com',
  'admin123',
  'super_admin'
);
```

**ডিফল্ট লগইন:**
- Username: `admin`
- Password: `admin123`

⚠️ **গুরুত্বপূর্ণ**: লগইন করার পর পাসওয়ার্ড পরিবর্তন করুন!

### 4. Posts Table (পোস্ট টেবিল)
```sql
CREATE TABLE posts (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  title TEXT NOT NULL,
  content TEXT,
  image_url TEXT,
  likes INTEGER DEFAULT 0,
  created_at TIMESTAMP DEFAULT NOW(),
  author_id UUID REFERENCES admins(id)
);
```

### 5. Comments Table (কমেন্ট টেবিল)
```sql
CREATE TABLE comments (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  post_id UUID REFERENCES posts(id) ON DELETE CASCADE,
  user_name TEXT NOT NULL,
  comment_text TEXT NOT NULL,
  created_at TIMESTAMP DEFAULT NOW()
);
```

## টেস্ট ডেটা যোগ করুন (ঐচ্ছিক)

```sql
-- কিছু টেস্ট সদস্য যোগ করুন
INSERT INTO members (name, position, phone, email) VALUES
('মোঃ রহিম', 'সভাপতি', '01711111111', 'rahim@example.com'),
('মোঃ করিম', 'সহ-সভাপতি', '01722222222', 'karim@example.com'),
('মোঃ আলম', 'সাধারণ সদস্য', '01733333333', 'alam@example.com');

-- কিছু টেস্ট লেনদেন যোগ করুন
INSERT INTO transactions (type, amount, description) VALUES
('income', 5000, 'মাসিক চাঁদা - জানুয়ারি'),
('expense', 2000, 'অফিস ভাড়া'),
('income', 3000, 'দান');
```

## সম্পন্ন! ✅

এখন আপনার অ্যাপ্লিকেশন সম্পূর্ণভাবে কাজ করবে।

-- Supabase Database Schema for KisanMarket AI
-- Run this in Supabase SQL Editor (safe and idempotent to run on existing databases)

-- Create farmer_profiles table
CREATE TABLE IF NOT EXISTS public.farmer_profiles (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL UNIQUE,
  full_name TEXT NOT NULL,
  email TEXT NOT NULL,
  mobile TEXT DEFAULT '',
  state TEXT DEFAULT 'Maharashtra',
  district TEXT DEFAULT 'Nashik',
  village TEXT DEFAULT '',
  preferred_language TEXT DEFAULT 'HI',
  crops TEXT DEFAULT 'Red Onion, Tomato',
  farm_size TEXT DEFAULT '5 Acres',
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Create indexes for better query performance
CREATE INDEX IF NOT EXISTS idx_farmer_profiles_user_id ON public.farmer_profiles(user_id);
CREATE INDEX IF NOT EXISTS idx_farmer_profiles_email ON public.farmer_profiles(email);

-- Enable Row Level Security (RLS)
ALTER TABLE public.farmer_profiles ENABLE ROW LEVEL SECURITY;

-- RLS Policies (idempotent)
DROP POLICY IF EXISTS "Users can view own profile" ON public.farmer_profiles;
CREATE POLICY "Users can view own profile" ON public.farmer_profiles
  FOR SELECT USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can insert own profile" ON public.farmer_profiles;
CREATE POLICY "Users can insert own profile" ON public.farmer_profiles
  FOR INSERT WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can update own profile" ON public.farmer_profiles;
CREATE POLICY "Users can update own profile" ON public.farmer_profiles
  FOR UPDATE USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can delete own profile" ON public.farmer_profiles;
CREATE POLICY "Users can delete own profile" ON public.farmer_profiles
  FOR DELETE USING (auth.uid() = user_id);

-- Function to automatically update updated_at timestamp
CREATE OR REPLACE FUNCTION public.handle_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SET search_path = public;

-- Trigger to automatically update updated_at on profile changes
DROP TRIGGER IF EXISTS trigger_farmer_profiles_updated_at ON public.farmer_profiles;
CREATE TRIGGER trigger_farmer_profiles_updated_at
  BEFORE UPDATE ON public.farmer_profiles
  FOR EACH ROW
  EXECUTE FUNCTION public.handle_updated_at();

-- Function to automatically create farmer profile on user signup
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER AS $$
BEGIN
  INSERT INTO public.farmer_profiles (
    user_id,
    full_name,
    email,
    mobile,
    state,
    district,
    village,
    preferred_language,
    crops,
    farm_size
  ) VALUES (
    NEW.id,
    COALESCE(NULLIF(NEW.raw_user_meta_data->>'full_name', ''), split_part(NEW.email, '@', 1)),
    NEW.email,
    COALESCE(NEW.raw_user_meta_data->>'mobile', ''),
    COALESCE(NULLIF(NEW.raw_user_meta_data->>'state', ''), 'Maharashtra'),
    COALESCE(NULLIF(NEW.raw_user_meta_data->>'district', ''), 'Nashik'),
    COALESCE(NEW.raw_user_meta_data->>'village', ''),
    COALESCE(NULLIF(NEW.raw_user_meta_data->>'preferred_language', ''), 'HI'),
    COALESCE(NULLIF(NEW.raw_user_meta_data->>'crops', ''), 'Red Onion, Tomato'),
    COALESCE(NULLIF(NEW.raw_user_meta_data->>'farm_size', ''), '5 Acres')
  )
  ON CONFLICT (user_id) DO NOTHING;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;

-- Trigger to automatically create profile on new user signup
DROP TRIGGER IF EXISTS trigger_handle_new_user ON auth.users;
CREATE TRIGGER trigger_handle_new_user
  AFTER INSERT ON auth.users
  FOR EACH ROW
  EXECUTE FUNCTION public.handle_new_user();

-- Grant permissions (trigger functions should not be RPC-callable by anon/authenticated)
REVOKE ALL ON FUNCTION public.handle_new_user() FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.handle_updated_at() FROM PUBLIC, anon, authenticated;
GRANT USAGE ON SCHEMA public TO anon, authenticated;
GRANT ALL ON public.farmer_profiles TO authenticated;

-- Create marketplace_products table for server-side filtered marketplace
CREATE TABLE IF NOT EXISTS public.marketplace_products (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  seller_id UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  seller_name TEXT NOT NULL,
  name TEXT NOT NULL,
  crop_name TEXT NOT NULL,
  category TEXT NOT NULL CHECK (category IN ('Vegetables', 'Fruits', 'Grains', 'Pulses', 'Spices', 'Cash Crops')),
  variety TEXT DEFAULT '',
  description TEXT DEFAULT '',
  price_per_unit NUMERIC(10, 2) NOT NULL CHECK (price_per_unit > 0),
  unit TEXT NOT NULL CHECK (unit IN ('kg', 'quintal', 'ton')),
  quantity_available NUMERIC(12, 2) NOT NULL CHECK (quantity_available >= 0),
  quality_grade TEXT NOT NULL DEFAULT 'Grade A',
  freshness TEXT NOT NULL DEFAULT 'Fresh Harvest',
  is_organic BOOLEAN NOT NULL DEFAULT false,
  state TEXT NOT NULL DEFAULT 'Maharashtra',
  district TEXT NOT NULL DEFAULT 'Nashik',
  city_village TEXT DEFAULT '',
  mandi_reference TEXT DEFAULT '',
  harvest_date DATE,
  image_url TEXT NOT NULL DEFAULT '/images/crops/red-onion.jpg',
  is_featured BOOLEAN NOT NULL DEFAULT false,
  views_count INTEGER NOT NULL DEFAULT 0,
  idempotency_key TEXT,
  status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'sold', 'paused', 'archived')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_marketplace_products_status_cat ON public.marketplace_products(status, category);
CREATE INDEX IF NOT EXISTS idx_marketplace_products_location ON public.marketplace_products(state, district);
CREATE INDEX IF NOT EXISTS idx_marketplace_products_price ON public.marketplace_products(price_per_unit);
CREATE INDEX IF NOT EXISTS idx_marketplace_products_created ON public.marketplace_products(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_marketplace_products_crop ON public.marketplace_products(crop_name);
CREATE INDEX IF NOT EXISTS idx_marketplace_products_seller_status ON public.marketplace_products(seller_id, status, updated_at DESC);
CREATE UNIQUE INDEX IF NOT EXISTS idx_marketplace_products_unique_active_lot
  ON public.marketplace_products (
    seller_id,
    lower(trim(crop_name)),
    lower(trim(coalesce(variety, ''))),
    price_per_unit,
    quantity_available,
    unit,
    lower(trim(quality_grade)),
    lower(trim(state)),
    lower(trim(district)),
    lower(trim(coalesce(city_village, '')))
  )
  WHERE seller_id IS NOT NULL AND status = 'active';
CREATE UNIQUE INDEX IF NOT EXISTS idx_marketplace_products_seller_idempotency
  ON public.marketplace_products (seller_id, idempotency_key)
  WHERE seller_id IS NOT NULL AND idempotency_key IS NOT NULL;

ALTER TABLE public.marketplace_products ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Public can view active marketplace products" ON public.marketplace_products;
CREATE POLICY "Public can view active marketplace products" ON public.marketplace_products
  FOR SELECT USING (status = 'active' OR auth.uid() = seller_id);

DROP POLICY IF EXISTS "Authenticated users can insert own products" ON public.marketplace_products;
CREATE POLICY "Authenticated users can insert own products" ON public.marketplace_products
  FOR INSERT WITH CHECK (auth.uid() = seller_id);

DROP POLICY IF EXISTS "Users can update own products" ON public.marketplace_products;
CREATE POLICY "Users can update own products" ON public.marketplace_products
  FOR UPDATE USING (auth.uid() = seller_id) WITH CHECK (auth.uid() = seller_id);

DROP POLICY IF EXISTS "Users can delete own products" ON public.marketplace_products;
CREATE POLICY "Users can delete own products" ON public.marketplace_products
  FOR DELETE USING (auth.uid() = seller_id);

DROP TRIGGER IF EXISTS trigger_marketplace_products_updated_at ON public.marketplace_products;
CREATE TRIGGER trigger_marketplace_products_updated_at
  BEFORE UPDATE ON public.marketplace_products
  FOR EACH ROW
  EXECUTE FUNCTION public.handle_updated_at();

-- Safe buyer-farmer inquiry table (prevents exposing private seller contact info)
CREATE TABLE IF NOT EXISTS public.product_inquiries (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  product_id UUID REFERENCES public.marketplace_products(id) ON DELETE CASCADE NOT NULL,
  seller_id UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  requester_user_id UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  buyer_name TEXT NOT NULL,
  buyer_contact TEXT NOT NULL,
  requested_quantity NUMERIC(12, 2),
  unit TEXT DEFAULT 'kg',
  message TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'reviewed', 'closed')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_product_inquiries_product ON public.product_inquiries(product_id);
CREATE INDEX IF NOT EXISTS idx_product_inquiries_seller ON public.product_inquiries(seller_id);

ALTER TABLE public.product_inquiries ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Users can create inquiries" ON public.product_inquiries;
CREATE POLICY "Users can create inquiries" ON public.product_inquiries
  FOR INSERT WITH CHECK (
    length(trim(buyer_name)) > 0
    AND length(trim(buyer_contact)) > 0
    AND length(trim(message)) > 0
  );

DROP POLICY IF EXISTS "Sellers and requesters can view own inquiries" ON public.product_inquiries;
CREATE POLICY "Sellers and requesters can view own inquiries" ON public.product_inquiries
  FOR SELECT USING (auth.uid() = seller_id OR auth.uid() = requester_user_id);

GRANT SELECT ON public.marketplace_products TO anon, authenticated;
GRANT INSERT, UPDATE, DELETE ON public.marketplace_products TO authenticated;
GRANT INSERT ON public.product_inquiries TO anon, authenticated;
GRANT SELECT ON public.product_inquiries TO authenticated;

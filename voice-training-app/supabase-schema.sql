-- 両声類訓練アプリ - Supabaseテーブル定義
-- このSQLをSupabaseのSQL Editorで実行してください

-- 1. recordingsテーブル（録音データ）
CREATE TABLE IF NOT EXISTS recordings (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT TIMEZONE('utc', NOW()) NOT NULL,
  duration NUMERIC NOT NULL,
  average_pitch NUMERIC,
  average_f1 NUMERIC,
  average_f2 NUMERIC,
  goal_id TEXT,
  audio_url TEXT NOT NULL
);

-- recordingsテーブルのインデックス
CREATE INDEX IF NOT EXISTS recordings_user_id_idx ON recordings(user_id);
CREATE INDEX IF NOT EXISTS recordings_created_at_idx ON recordings(created_at DESC);
CREATE INDEX IF NOT EXISTS recordings_goal_id_idx ON recordings(goal_id);

-- 2. progressテーブル（進捗データ）
CREATE TABLE IF NOT EXISTS progress (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  date DATE NOT NULL,
  session_count INTEGER NOT NULL DEFAULT 0,
  average_pitch NUMERIC NOT NULL,
  average_f1 NUMERIC NOT NULL,
  average_f2 NUMERIC NOT NULL,
  total_duration NUMERIC NOT NULL DEFAULT 0,
  UNIQUE(user_id, date)
);

-- progressテーブルのインデックス
CREATE INDEX IF NOT EXISTS progress_user_id_idx ON progress(user_id);
CREATE INDEX IF NOT EXISTS progress_date_idx ON progress(date DESC);

-- 3. user_profilesテーブル（ユーザープロフィール）
CREATE TABLE IF NOT EXISTS user_profiles (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL UNIQUE,
  display_name TEXT,
  avatar_url TEXT,
  current_goal_id TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT TIMEZONE('utc', NOW()) NOT NULL,
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT TIMEZONE('utc', NOW()) NOT NULL
);

-- user_profilesテーブルのインデックス
CREATE INDEX IF NOT EXISTS user_profiles_user_id_idx ON user_profiles(user_id);

-- 4. Row Level Security (RLS) ポリシー設定

-- recordingsテーブルのRLS有効化
ALTER TABLE recordings ENABLE ROW LEVEL SECURITY;

-- ユーザーは自分の録音のみ閲覧可能
CREATE POLICY "Users can view own recordings"
  ON recordings FOR SELECT
  USING (auth.uid() = user_id);

-- ユーザーは自分の録音のみ作成可能
CREATE POLICY "Users can insert own recordings"
  ON recordings FOR INSERT
  WITH CHECK (auth.uid() = user_id);

-- ユーザーは自分の録音のみ削除可能
CREATE POLICY "Users can delete own recordings"
  ON recordings FOR DELETE
  USING (auth.uid() = user_id);

-- progressテーブルのRLS有効化
ALTER TABLE progress ENABLE ROW LEVEL SECURITY;

-- ユーザーは自分の進捗のみ閲覧可能
CREATE POLICY "Users can view own progress"
  ON progress FOR SELECT
  USING (auth.uid() = user_id);

-- ユーザーは自分の進捗のみ作成・更新可能
CREATE POLICY "Users can upsert own progress"
  ON progress FOR INSERT
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update own progress"
  ON progress FOR UPDATE
  USING (auth.uid() = user_id);

-- user_profilesテーブルのRLS有効化
ALTER TABLE user_profiles ENABLE ROW LEVEL SECURITY;

-- ユーザーは自分のプロフィールのみ閲覧可能
CREATE POLICY "Users can view own profile"
  ON user_profiles FOR SELECT
  USING (auth.uid() = user_id);

-- ユーザーは自分のプロフィールのみ作成可能
CREATE POLICY "Users can insert own profile"
  ON user_profiles FOR INSERT
  WITH CHECK (auth.uid() = user_id);

-- ユーザーは自分のプロフィールのみ更新可能
CREATE POLICY "Users can update own profile"
  ON user_profiles FOR UPDATE
  USING (auth.uid() = user_id);

-- 5. ストレージバケット作成（音声ファイル保存用）
-- 注意: これはSupabaseのStorageセクションで手動作成するか、以下を実行
-- Storageのポリシーは別途UIから設定が必要です

INSERT INTO storage.buckets (id, name, public)
VALUES ('recordings', 'recordings', false)
ON CONFLICT (id) DO NOTHING;

-- ストレージのRLSポリシー（読み取り）
CREATE POLICY "Users can view own recording files"
  ON storage.objects FOR SELECT
  USING (
    bucket_id = 'recordings' AND
    auth.uid()::text = (storage.foldername(name))[1]
  );

-- ストレージのRLSポリシー（アップロード）
CREATE POLICY "Users can upload own recording files"
  ON storage.objects FOR INSERT
  WITH CHECK (
    bucket_id = 'recordings' AND
    auth.uid()::text = (storage.foldername(name))[1]
  );

-- ストレージのRLSポリシー（削除）
CREATE POLICY "Users can delete own recording files"
  ON storage.objects FOR DELETE
  USING (
    bucket_id = 'recordings' AND
    auth.uid()::text = (storage.foldername(name))[1]
  );

-- 6. トリガー: updated_atの自動更新
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
   NEW.updated_at = TIMEZONE('utc', NOW());
   RETURN NEW;
END;
$$ language 'plpgsql';

CREATE TRIGGER update_user_profiles_updated_at
  BEFORE UPDATE ON user_profiles
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();

-- 完了メッセージ
DO $$
BEGIN
  RAISE NOTICE 'Supabase schema setup completed successfully!';
  RAISE NOTICE 'Next steps:';
  RAISE NOTICE '1. Enable email authentication in Supabase Auth settings';
  RAISE NOTICE '2. Configure storage bucket policies in Supabase Storage UI';
  RAISE NOTICE '3. Copy .env.local.example to .env.local and add your credentials';
END $$;

import VoiceAnalyzer from '@/components/VoiceAnalyzer';
import GoalSelector from '@/components/GoalSelector';
import ProgressView from '@/components/ProgressView';

export default function Home() {
  return (
    <main className="flex min-h-screen flex-col items-center p-8 py-12">
      <div className="z-10 max-w-5xl w-full space-y-8">
        <div>
          <h1 className="text-4xl font-bold text-center mb-4">
            両声類訓練アプリ
          </h1>
          <p className="text-center text-lg mb-2 text-gray-600">
            リアルタイム音声分析による両声類トレーニング
          </p>
          <p className="text-center text-sm text-gray-500">
            Phase 2: 目標設定・録音・進捗トラッキング
          </p>
        </div>

        <GoalSelector />

        <VoiceAnalyzer />

        <ProgressView />
      </div>
    </main>
  );
}

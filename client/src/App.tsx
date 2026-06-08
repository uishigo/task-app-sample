import { useState } from 'react';
import { useAuth } from './hooks/useAuth';
import { useTasks } from './hooks/useTasks';
import { useNotificationSettings } from './hooks/useNotificationSettings';
import { usePushNotification } from './hooks/usePushNotification';
import { AuthForm } from './components/AuthForm';
import { ResetPasswordForm } from './components/ResetPasswordForm';
import { Header } from './components/Header';
import { TaskBoard } from './components/TaskBoard';
import { DeadlineAlert } from './components/DeadlineAlert';
import { NotificationSettingsModal } from './components/NotificationSettingsModal';

/**
 * アプリのルートコンポーネント。
 * 認証状態に応じてログイン画面とメイン画面を切り替える。
 * - loading 中: スピナー代わりのローディングテキストを表示
 * - パスワードリセットリンクから戻った場合: ResetPasswordForm を表示
 * - 未認証: AuthForm のみ表示
 * - 認証済み: Header + DeadlineAlert + TaskBoard + 設定モーダルを表示
 */
function App() {
  const { session, loading, isRecoveryMode, signOut } = useAuth();
  const { tasks, loading: tasksLoading, error, addTask, updateTask, deleteTask, reorderTasks } = useTasks(session?.user.id);
  const { settingsList, updateSettingsList } = useNotificationSettings();
  const { isSupported: pushSupported, isSubscribed: pushSubscribed, isLoading: pushLoading, error: pushError, subscribe, unsubscribe, syncSettings } = usePushNotification(settingsList);
  const [showSettingsModal, setShowSettingsModal] = useState(false);

  const handleSaveSettings = (newList: typeof settingsList) => {
    updateSettingsList(newList);
    syncSettings(newList);
  };

  if (loading) {
    return (
      <div style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
        <p style={{ color: '#64748b' }}>読み込み中...</p>
      </div>
    );
  }

  if (isRecoveryMode) {
    return <ResetPasswordForm />;
  }

  if (!session) {
    return <AuthForm />;
  }

  return (
    <div style={{ minHeight: '100vh', display: 'flex', flexDirection: 'column', background: '#f1f5f9' }}>
      <Header
        session={session}
        onSignOut={signOut}
        onOpenNotificationSettings={() => setShowSettingsModal(true)}
      />
      <DeadlineAlert tasks={tasks} settingsList={settingsList} />
      <TaskBoard
        tasks={tasks}
        loading={tasksLoading}
        error={error}
        settingsList={settingsList}
        onAdd={addTask}
        onUpdate={updateTask}
        onDelete={deleteTask}
        onReorder={reorderTasks}
      />
      {showSettingsModal && (
        <NotificationSettingsModal
          settingsList={settingsList}
          onSave={handleSaveSettings}
          onClose={() => setShowSettingsModal(false)}
          pushSupported={pushSupported}
          pushSubscribed={pushSubscribed}
          pushLoading={pushLoading}
          pushError={pushError}
          onSubscribe={subscribe}
          onUnsubscribe={unsubscribe}
        />
      )}
    </div>
  );
}

export default App;

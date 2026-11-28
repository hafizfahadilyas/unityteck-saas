import { useEffect, useState, type ReactNode } from 'react';

/**
 * Keep recently visited admin tabs mounted (hidden) so switching
 * does not remount → no repeat Suspense / full-page loading.
 * Cap memory: drop oldest (except active).
 */
export function useTabKeepAlive(activeTab: string, maxKept = 10): Set<string> {
  const [kept, setKept] = useState<string[]>(() => [activeTab || 'dashboard']);

  useEffect(() => {
    const id = String(activeTab || '').trim();
    if (!id) return;
    setKept((prev) => {
      if (prev[0] === id) return prev;
      const next = [id, ...prev.filter((t) => t !== id)];
      return next.slice(0, Math.max(3, maxKept));
    });
  }, [activeTab, maxKept]);

  return new Set(kept);
}

/** Hidden but mounted — preserves state + skips Suspense flash on revisit. */
export function KeepAlivePane({
  tabId,
  activeTab,
  kept,
  children,
}: {
  tabId: string;
  activeTab: string;
  kept: Set<string>;
  children: ReactNode;
}) {
  if (!kept.has(tabId)) return null;
  const show = activeTab === tabId;
  return (
    <div
      hidden={!show}
      aria-hidden={!show}
      className={show ? undefined : 'hidden'}
      data-keepalive-tab={tabId}
      style={show ? undefined : { display: 'none' }}
    >
      {children}
    </div>
  );
}

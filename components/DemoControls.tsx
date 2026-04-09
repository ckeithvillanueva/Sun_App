'use client';

import { useRouter, useSearchParams, usePathname } from 'next/navigation';
import { DEMO_SCENARIOS, type DemoScenario } from '@/lib/demo-data';
import { colors } from '@/lib/colors';

export default function DemoControls() {
  const searchParams = useSearchParams();
  const pathname     = usePathname();
  const router       = useRouter();

  // Only render when ?demo= is present in the URL
  if (!searchParams.has('demo')) return null;

  const current = searchParams.get('demo') as DemoScenario | null;

  function setScenario(scenario: DemoScenario) {
    const params = new URLSearchParams(searchParams.toString());
    params.set('demo', scenario);
    router.push(`${pathname}?${params.toString()}`);
  }

  function closDemo() {
    const params = new URLSearchParams(searchParams.toString());
    params.delete('demo');
    router.push(`${pathname}?${params.toString()}`);
  }

  return (
    <div
      style={{
        position: 'fixed',
        bottom: 24,
        left: '50%',
        transform: 'translateX(-50%)',
        zIndex: 50,
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        gap: 8,
        pointerEvents: 'none',
      }}
    >
      {/* Scenario pills */}
      <div
        style={{
          display: 'flex',
          gap: 6,
          flexWrap: 'wrap',
          justifyContent: 'center',
          pointerEvents: 'auto',
          padding: '8px 12px',
          borderRadius: 16,
          backgroundColor: colors.ironGrey + 'ee',
          backdropFilter: 'blur(8px)',
          maxWidth: 360,
        }}
      >
        {(Object.entries(DEMO_SCENARIOS) as [DemoScenario, typeof DEMO_SCENARIOS[DemoScenario]][]).map(
          ([key, { label, emoji }]) => {
            const isActive = current === key;
            return (
              <button
                key={key}
                onClick={() => setScenario(key)}
                style={{
                  fontSize: 11,
                  fontWeight: 600,
                  padding: '4px 10px',
                  borderRadius: 999,
                  border: 'none',
                  cursor: 'pointer',
                  backgroundColor: isActive ? colors.saffron : colors.darkTeal,
                  color: isActive ? colors.deepSpaceBlue : colors.sandDune,
                  whiteSpace: 'nowrap',
                  transition: 'background-color 0.15s',
                }}
              >
                {emoji} {label}
              </button>
            );
          }
        )}

        {/* Close button */}
        <button
          onClick={closDemo}
          style={{
            fontSize: 11,
            fontWeight: 600,
            padding: '4px 10px',
            borderRadius: 999,
            border: 'none',
            cursor: 'pointer',
            backgroundColor: colors.lobsterPink,
            color: 'white',
            whiteSpace: 'nowrap',
          }}
        >
          ✕ Exit Demo
        </button>
      </div>

      {/* Demo label */}
      <span
        style={{
          fontSize: 10,
          color: colors.coolSteel,
          pointerEvents: 'none',
          letterSpacing: '0.06em',
          textTransform: 'uppercase',
        }}
      >
        Demo Mode
      </span>
    </div>
  );
}

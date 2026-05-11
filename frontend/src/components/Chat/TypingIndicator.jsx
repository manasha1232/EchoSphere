// TypingIndicator.jsx
export default function TypingIndicator() {
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: '8px', padding: '4px 0', height: '32px' }}>
      <div style={{ display: 'flex', gap: '4px', background: 'var(--surface2)', padding: '8px 12px', borderRadius: '16px', borderBottomLeftRadius: '4px' }}>
        {[0, 1, 2].map(i => (
          <span
            key={i}
            style={{
              width: 7, height: 7, borderRadius: '50%', background: 'var(--text3)',
              display: 'inline-block',
              animation: `bounce 0.9s ${i * 0.15}s infinite`,
            }}
          />
        ))}
      </div>
      <style>{`@keyframes bounce{0%,100%{transform:translateY(0)}50%{transform:translateY(-5px)}}`}</style>
    </div>
  );
}

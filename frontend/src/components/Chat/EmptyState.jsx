export default function EmptyState() {
  return (
    <div style={{
      flex: 1, display: 'flex', flexDirection: 'column',
      alignItems: 'center', justifyContent: 'center',
      color: 'var(--text3)', padding: '32px',
    }}>
      <div style={{ fontSize: 56, marginBottom: 16, opacity: 0.3 }}>💬</div>
      <div style={{ fontFamily: "'Syne', sans-serif", fontSize: 18, fontWeight: 700, color: 'var(--text2)', marginBottom: 6 }}>
        Your messages
      </div>
      <div style={{ fontSize: 13, textAlign: 'center', lineHeight: 1.6, maxWidth: 240 }}>
        Search for someone in the sidebar to start a conversation
      </div>
    </div>
  );
}

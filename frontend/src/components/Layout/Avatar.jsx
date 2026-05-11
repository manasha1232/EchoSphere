const COLORS = [
  'linear-gradient(135deg,#7c6bff,#ff5fa0)',
  'linear-gradient(135deg,#ff5fa0,#ff9f1c)',
  'linear-gradient(135deg,#00e5b0,#7c6bff)',
  'linear-gradient(135deg,#ff9f1c,#ff5fa0)',
  'linear-gradient(135deg,#00e5b0,#ff9f1c)',
  'linear-gradient(135deg,#7c6bff,#00e5b0)',
];

function getColor(name) {
  if (!name) return COLORS[0];
  const idx = name.charCodeAt(0) % COLORS.length;
  return COLORS[idx];
}

function getInitials(name) {
  if (!name) return '?';
  return name.split(' ').map(w => w[0]).join('').slice(0, 2).toUpperCase();
}

export default function Avatar({ name, avatar, size = 40, onClick }) {
  const style = {
    width: size,
    height: size,
    borderRadius: '50%',
    flexShrink: 0,
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    fontFamily: "'Syne', sans-serif",
    fontWeight: 700,
    fontSize: size * 0.35,
    color: '#fff',
    background: getColor(name),
    objectFit: 'cover',
    cursor: onClick ? 'pointer' : undefined,
    userSelect: 'none',
  };

  if (avatar) {
    return (
      <img
        src={avatar}
        alt={name}
        style={style}
        onClick={onClick}
        onError={e => { e.target.style.display = 'none'; }}
      />
    );
  }

  return (
    <div style={style} onClick={onClick}>
      {getInitials(name)}
    </div>
  );
}

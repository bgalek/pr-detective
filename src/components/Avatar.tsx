export default function Avatar({ name }: { name: string }) {
  let hue = 0;
  for (const character of name) hue = (hue * 31 + character.charCodeAt(0)) % 360;
  return (
    <span
      className="avatar-fake"
      style={{ backgroundColor: `hsl(${hue} 55% 45%)` }}
      aria-hidden="true"
    >
      {name[0]?.toUpperCase() ?? "?"}
    </span>
  );
}

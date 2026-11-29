import ViewportTyping from './ViewportTyping.jsx';

export default function SectionHeading({ badge, title, description, typing = false }) {
  return (
    <div className="site-section-header">
      {badge ? <span className="section-badge">{badge}</span> : null}
      <h2 className="section-title">{title}</h2>
      {description ? <p className="section-description">{typing ? <ViewportTyping key={description} text={description} /> : description}</p> : null}
    </div>
  );
}

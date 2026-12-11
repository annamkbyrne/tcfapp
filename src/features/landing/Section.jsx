/** Section shell: surface colour, landmark name from its heading, one container. */
export function Section({ id, surface, label, children, className = '' }) {
  return (
    <section id={id} className={`section surface-${surface} ${className}`.trim()} aria-labelledby={`${id}-h`} data-section={label}>
      <div className="container">{children}</div>
    </section>
  );
}

/** Eyebrow label + H2 with an optional Playfair accent. Returns the heading group. */
export function Head({ id, eyebrow, title, accent, end, className = '' }) {
  return (
    <header className={`head ${className}`.trim()}>
      {eyebrow ? <p className="label">{eyebrow}</p> : null}
      <h2 id={`${id}-h`}>
        {title}
        {accent ? <> <span className="accent">{accent}</span></> : null}
        {end ? <> {end}</> : null}
      </h2>
    </header>
  );
}

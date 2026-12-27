export function Directions({ steps }: { steps: string }) {
  return (
    <ul className="directions">
      {steps.split(/(?<=\.)\s+/).map((step, i) => (
        <li key={i}>{step}</li>
      ))}
    </ul>
  );
}

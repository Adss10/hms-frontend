import Card from "../components/ui/Card.jsx";

export default function ComingSoon({ title, description }) {
  return (
    <div className="space-y-1">
      <h1 className="text-2xl font-bold">{title}</h1>
      {description ? <p className="mb-4 text-sm text-ink-800/60">{description}</p> : null}
      <Card className="mt-4">
        <p className="text-sm text-ink-800/60">
          This module isn't built yet — the dashboard shell, auth, and API layer are wired up and ready for it.
        </p>
      </Card>
    </div>
  );
}

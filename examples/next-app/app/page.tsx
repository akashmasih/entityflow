import Link from "next/link";

export default function HomePage() {
  return (
    <div className="container">
      <h1>EntityFlow Example</h1>
      <p style={{ color: "var(--muted)", marginBottom: "1.5rem" }}>
        A small Next.js app showing CRUD with EntityFlow + React Query: list with
        pagination, create, update, and delete with optimistic updates.
      </p>
      <nav className="nav">
        <Link href="/posts">View posts (list + pagination)</Link>
        <Link href="/posts/new">Create a post</Link>
      </nav>
    </div>
  );
}
